import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { Analysis } from './schemas/analysis.schema';

const COLORS = {
  primary: '#7c3aed',
  primaryLight: '#a78bfa',
  dark: '#1a1a2e',
  muted: '#64748b',
  border: '#e2e8f0',
  success: '#059669',
  successBg: '#ecfdf5',
  danger: '#dc2626',
  dangerBg: '#fef2f2',
  surface: '#f8fafc',
  white: '#ffffff',
};

@Injectable()
export class ReportPdfService {
  generate(analysis: Analysis): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 0, bufferPages: true });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width;
      const margin = 48;
      const contentWidth = pageWidth - margin * 2;
      let y = 0;

      const ensureSpace = (needed: number) => {
        if (y + needed > doc.page.height - 60) {
          doc.addPage();
          y = margin;
        }
      };

      const drawSectionTitle = (title: string) => {
        ensureSpace(36);
        doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.dark).text(title, margin, y);
        y += 18;
        doc.moveTo(margin, y).lineTo(margin + contentWidth, y).strokeColor(COLORS.primary).lineWidth(2).stroke();
        y += 14;
      };

      // Header band
      doc.rect(0, 0, pageWidth, 120).fill(COLORS.primary);
      doc.rect(0, 110, pageWidth, 10).fill(COLORS.primaryLight);

      doc.font('Helvetica-Bold').fontSize(26).fillColor(COLORS.white)
        .text('CareerCipher Report', margin, 32, { width: contentWidth });
      doc.font('Helvetica').fontSize(11).fillColor('#e9d5ff')
        .text('AI-powered ATS compatibility & job match assessment', margin, 68);

      const createdAt = (analysis as Analysis & { createdAt?: Date }).createdAt;
      const date = new Date(createdAt || Date.now()).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      });
      doc.font('Helvetica').fontSize(10).fillColor('#ddd6fe')
        .text(date, margin, 90, { align: 'right', width: contentWidth });

      y = 140;

      // Meta card
      doc.roundedRect(margin, y, contentWidth, 56, 8).fillAndStroke(COLORS.surface, COLORS.border);
      doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.dark).text('Target Role', margin + 16, y + 12);
      doc.font('Helvetica').fontSize(12).fillColor(COLORS.primary).text(analysis.jobTitle, margin + 16, y + 28);
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted)
        .text(`Source: ${analysis.fileName}`, margin + 16, y + 44, { width: contentWidth - 32 });

      y += 72;

      // Score cards
      const cardW = (contentWidth - 16) / 2;
      const drawScoreCard = (x: number, score: string, label: string, sublabel: string, accent: string) => {
        doc.roundedRect(x, y, cardW, 88, 10).fillAndStroke(COLORS.white, COLORS.border);
        doc.circle(x + cardW / 2, y + 36, 28).fill(accent);
        doc.font('Helvetica-Bold').fontSize(22).fillColor(COLORS.white)
          .text(score, x, y + 24, { width: cardW, align: 'center' });
        doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.dark)
          .text(label, x + 12, y + 62, { width: cardW - 24, align: 'center' });
        doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted)
          .text(sublabel, x + 12, y + 76, { width: cardW - 24, align: 'center' });
      };

      drawScoreCard(margin, String(analysis.atsScore), 'ATS Score', 'out of 100', COLORS.primary);
      drawScoreCard(margin + cardW + 16, `${analysis.jobMatchScore}%`, 'Job Match', 'keyword alignment', '#059669');

      y += 104;

      // Section scores
      drawSectionTitle('Section Breakdown');
      const sections = Object.entries(analysis.sectionScores || {});
      sections.forEach(([key, val]) => {
        ensureSpace(28);
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark).text(label, margin, y, { width: 90 });
        const barX = margin + 100;
        const barW = contentWidth - 140;
        doc.roundedRect(barX, y + 3, barW, 8, 4).fill(COLORS.border);
        doc.roundedRect(barX, y + 3, (barW * val) / 100, 8, 4).fill(COLORS.primary);
        doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.dark)
          .text(`${val}%`, margin + contentWidth - 30, y, { width: 30, align: 'right' });
        y += 22;
      });

      y += 8;

      // Keywords
      drawSectionTitle(`Matched Keywords (${analysis.matchedKeywords?.length || 0})`);
      if (analysis.matchedKeywords?.length) {
        y = this.drawKeywordTags(doc, analysis.matchedKeywords, margin, y, contentWidth, COLORS.successBg, COLORS.success, ensureSpace);
      } else {
        doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text('No keyword matches detected.', margin, y);
        y += 24;
      }

      drawSectionTitle(`Missing Keywords (${analysis.missingKeywords?.length || 0})`);
      if (analysis.missingKeywords?.length) {
        y = this.drawKeywordTags(doc, analysis.missingKeywords, margin, y, contentWidth, COLORS.dangerBg, COLORS.danger, ensureSpace);
      } else {
        doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text('Great coverage — no gaps found!', margin, y);
        y += 24;
      }

      // Suggestions
      drawSectionTitle('Improvement Suggestions');
      (analysis.suggestions || []).forEach((s, i) => {
        ensureSpace(40);
        doc.roundedRect(margin, y, 22, 22, 6).fill(COLORS.primary);
        doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.white)
          .text(String(i + 1), margin, y + 6, { width: 22, align: 'center' });
        const textH = doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark)
          .heightOfString(s, { width: contentWidth - 36 });
        doc.text(s, margin + 32, y + 4, { width: contentWidth - 36 });
        y += Math.max(textH + 12, 30);
      });

      y += 8;

      // AI Feedback
      drawSectionTitle('AI Feedback');
      ensureSpace(80);
      const feedback = (analysis.aiFeedback || '').trim() || this.buildPdfFallbackFeedback(analysis);
      const feedbackH = doc.font('Helvetica').fontSize(10).fillColor(COLORS.dark)
        .heightOfString(feedback, { width: contentWidth - 32 });
      const boxH = feedbackH + 28;
      ensureSpace(boxH);
      doc.roundedRect(margin, y, contentWidth, boxH, 10).fillAndStroke(COLORS.surface, COLORS.border);
      doc.text(feedback, margin + 16, y + 14, { width: contentWidth - 32, lineGap: 4 });
      y += boxH + 16;

      // Footer on each page
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted)
          .text(
            `CareerCipher · Page ${i + 1} of ${pages.count}`,
            margin,
            doc.page.height - 36,
            { width: contentWidth, align: 'center' },
          );
      }

      doc.end();
    });
  }

  private drawKeywordTags(
    doc: InstanceType<typeof PDFDocument>,
    keywords: string[],
    margin: number,
    startY: number,
    contentWidth: number,
    bg: string,
    fg: string,
    ensureSpace: (n: number) => void,
  ): number {
    if (!keywords.length) return startY;

    let x = margin;
    let y = startY;
    const tagH = 22;
    const gap = 6;

    keywords.forEach((kw) => {
      const tagW = doc.font('Helvetica').fontSize(9).widthOfString(kw) + 20;
      if (x + tagW > margin + contentWidth) {
        x = margin;
        y += tagH + gap;
        ensureSpace(tagH + gap);
      }
      ensureSpace(tagH + 4);
      doc.roundedRect(x, y, tagW, tagH, 11).fill(bg);
      doc.font('Helvetica').fontSize(9).fillColor(fg).text(kw, x + 10, y + 6);
      x += tagW + gap;
    });

    return y + tagH + 16;
  }

  private buildPdfFallbackFeedback(analysis: Analysis): string {
    const matched = (analysis.matchedKeywords || []).slice(0, 5).join(', ');
    const missing = (analysis.missingKeywords || []).slice(0, 5).join(', ');
    return (
      `ATS Score: ${analysis.atsScore}/100 · Job Match: ${analysis.jobMatchScore}% for ${analysis.jobTitle}. ` +
      (matched ? `Strengths include ${matched}. ` : '') +
      (missing ? `Consider adding ${missing} to improve alignment.` : 'Keyword coverage looks strong for this role.')
    );
  }
}
