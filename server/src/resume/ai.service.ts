import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface AnalysisResult {
  atsScore: number;
  jobMatchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
  aiFeedback: string;
  sectionScores: Record<string, number>;
}

@Injectable()
export class AiService {
  private openai: OpenAI | null = null;

  constructor(private config: ConfigService) {
    const key = this.config.get<string>('OPENAI_API_KEY');
    if (key && key !== 'your-openai-api-key-here') {
      this.openai = new OpenAI({ apiKey: key });
    }
  }

  async analyze(resumeText: string, jobTitle: string, jobDescription: string): Promise<AnalysisResult> {
    if (this.openai) {
      try {
        return await this.analyzeWithOpenAI(resumeText, jobTitle, jobDescription);
      } catch (err) {
        console.warn('OpenAI failed, using local analysis:', (err as Error).message);
      }
    }
    return this.analyzeLocally(resumeText, jobTitle, jobDescription);
  }

  private async analyzeWithOpenAI(
    resumeText: string,
    jobTitle: string,
    jobDescription: string,
  ): Promise<AnalysisResult> {
    const prompt = `You are an expert ATS resume analyzer. Analyze this resume against the job posting.

JOB TITLE: ${jobTitle}
JOB DESCRIPTION: ${jobDescription}

RESUME TEXT:
${resumeText.slice(0, 6000)}

Return ONLY valid JSON with this exact structure (all fields required, aiFeedback must be 2-3 full paragraphs of personalized analysis):
{
  "atsScore": <number 0-100>,
  "jobMatchScore": <number 0-100>,
  "matchedKeywords": [<strings>],
  "missingKeywords": [<strings>],
  "suggestions": [<3-5 actionable improvement strings>],
  "aiFeedback": "<REQUIRED: 2-3 paragraphs of detailed, personalized feedback referencing specific resume strengths and gaps for this job>",
  "sectionScores": { "formatting": <0-100>, "skills": <0-100>, "experience": <0-100>, "education": <0-100> }
}`;

    const response = await this.openai!.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert resume analyst. Always return complete JSON. The aiFeedback field must never be empty.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('Empty OpenAI response');

    const raw = JSON.parse(content) as Record<string, unknown>;
    let result = this.normalizeResult(raw, resumeText, jobTitle, jobDescription);

    if (!result.aiFeedback.trim()) {
      const aiFeedback = await this.generateDedicatedFeedback(resumeText, jobTitle, jobDescription, result);
      if (aiFeedback) result = { ...result, aiFeedback };
    }

    if (!result.aiFeedback.trim()) {
      result = { ...result, aiFeedback: this.buildDynamicFeedback(result, jobTitle) };
    }

    return result;
  }

  private async generateDedicatedFeedback(
    resumeText: string,
    jobTitle: string,
    jobDescription: string,
    scores: AnalysisResult,
  ): Promise<string> {
    if (!this.openai) return '';

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are an expert career coach. Write clear, specific resume feedback in 2-3 paragraphs. Reference actual skills and gaps. Do not use bullet points.',
          },
          {
            role: 'user',
            content: `Write personalized resume feedback for a candidate applying to: ${jobTitle}

Job Description:
${jobDescription.slice(0, 2000)}

Resume excerpt:
${resumeText.slice(0, 3000)}

Analysis scores — ATS: ${scores.atsScore}/100, Job Match: ${scores.jobMatchScore}%
Matched keywords: ${scores.matchedKeywords.slice(0, 10).join(', ') || 'none'}
Missing keywords: ${scores.missingKeywords.slice(0, 10).join(', ') || 'none'}
Section scores: ${JSON.stringify(scores.sectionScores)}

Write 2-3 paragraphs of actionable, personalized feedback.`,
          },
        ],
        temperature: 0.5,
        max_tokens: 700,
      });

      return response.choices[0]?.message?.content?.trim() || '';
    } catch {
      return '';
    }
  }

  private normalizeResult(
    raw: Record<string, unknown>,
    resumeText: string,
    jobTitle: string,
    jobDescription: string,
  ): AnalysisResult {
    const local = this.analyzeLocally(resumeText, jobTitle, jobDescription);

    const pickString = (...keys: string[]): string => {
      for (const key of keys) {
        const val = raw[key];
        if (typeof val === 'string' && val.trim()) return val.trim();
      }
      return '';
    };

    const pickNumber = (keys: string[], fallback: number): number => {
      for (const key of keys) {
        const val = raw[key];
        if (typeof val === 'number' && !Number.isNaN(val)) return Math.round(Math.min(100, Math.max(0, val)));
      }
      return fallback;
    };

    const pickArray = (...keys: string[]): string[] => {
      for (const key of keys) {
        const val = raw[key];
        if (Array.isArray(val)) return val.map(String).filter(Boolean);
      }
      return [];
    };

    const pickSectionScores = (): Record<string, number> => {
      const scores = raw.sectionScores || raw.section_scores || raw.sections;
      if (scores && typeof scores === 'object' && !Array.isArray(scores)) {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(scores as Record<string, unknown>)) {
          if (typeof v === 'number') out[k] = Math.round(Math.min(100, Math.max(0, v)));
        }
        if (Object.keys(out).length) return out;
      }
      return local.sectionScores;
    };

    const atsScore = pickNumber(['atsScore', 'ats_score', 'ats'], local.atsScore);
    const jobMatchScore = pickNumber(['jobMatchScore', 'job_match_score', 'jobMatch', 'matchScore'], local.jobMatchScore);
    const matchedKeywords = pickArray('matchedKeywords', 'matched_keywords', 'matched') || local.matchedKeywords;
    const missingKeywords = pickArray('missingKeywords', 'missing_keywords', 'missing') || local.missingKeywords;
    const suggestions = pickArray('suggestions', 'improvements', 'recommendations') || local.suggestions;
    const sectionScores = pickSectionScores();

    let aiFeedback = pickString(
      'aiFeedback',
      'ai_feedback',
      'feedback',
      'analysis',
      'summary',
      'detailedFeedback',
      'detailed_feedback',
    );

    // Sometimes OpenAI nests feedback inside an object
    if (!aiFeedback) {
      const nested = raw.feedback || raw.analysis;
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        const nestedObj = nested as Record<string, unknown>;
        aiFeedback =
          (typeof nestedObj.text === 'string' ? nestedObj.text.trim() : '') ||
          (typeof nestedObj.content === 'string' ? nestedObj.content.trim() : '') ||
          (typeof nestedObj.summary === 'string' ? nestedObj.summary.trim() : '');
      }
    }

    const result: AnalysisResult = {
      atsScore,
      jobMatchScore,
      matchedKeywords,
      missingKeywords,
      suggestions: suggestions.length ? suggestions : local.suggestions,
      sectionScores,
      aiFeedback,
    };

    if (!result.aiFeedback.trim()) {
      result.aiFeedback = this.buildDynamicFeedback(result, jobTitle);
    }

    return result;
  }

  private buildDynamicFeedback(result: AnalysisResult, jobTitle: string): string {
    const { atsScore, jobMatchScore, matchedKeywords, missingKeywords, sectionScores, suggestions } = result;

    const atsLabel = atsScore >= 80 ? 'excellent' : atsScore >= 60 ? 'solid' : 'needs improvement';
    const matchLabel = jobMatchScore >= 75 ? 'strong' : jobMatchScore >= 50 ? 'moderate' : 'limited';

    const sections = Object.entries(sectionScores || {});
    const weakest = sections.length ? sections.reduce((a, b) => (a[1] <= b[1] ? a : b)) : null;
    const strongest = sections.length ? sections.reduce((a, b) => (a[1] >= b[1] ? a : b)) : null;

    const p1 =
      `For the ${jobTitle} position, your resume received an ATS compatibility score of ${atsScore}/100 (${atsLabel}) ` +
      `and a ${jobMatchScore}% job match rating (${matchLabel} alignment with the role requirements). ` +
      `This assessment is based on keyword overlap, section structure, and how well your experience maps to the job description.`;

    const p2 = matchedKeywords.length
      ? `Your resume shows relevant strengths in ${matchedKeywords.slice(0, 6).join(', ')}. ` +
        (strongest
          ? `The ${strongest[0]} section performs best at ${strongest[1]}%, which helps ATS systems parse your qualifications clearly.`
          : 'Key technical and role-specific terms from the job posting appear in your resume.')
      : `Your resume has limited keyword overlap with the ${jobTitle} job description. ` +
        `ATS systems may rank it lower unless you incorporate more role-specific terminology from the posting.`;

    const p3 = missingKeywords.length
      ? `To improve your chances, consider adding missing keywords such as ${missingKeywords.slice(0, 5).join(', ')}. ` +
        (weakest
          ? `Focus on strengthening your ${weakest[0]} section (currently ${weakest[1]}%). `
          : '') +
        (suggestions[0] ? `${suggestions[0]}. ` : '') +
        `Tailoring your summary and experience bullets to mirror the job description language will significantly boost your match rate.`
      : `Your keyword coverage is strong for this role. ` +
        (suggestions[0] ? `${suggestions[0]}. ` : '') +
        `Adding quantified achievements and impact metrics will help you stand out in recruiter reviews.`;

    return `${p1}\n\n${p2}\n\n${p3}`;
  }

  private analyzeLocally(resumeText: string, jobTitle: string, jobDescription: string): AnalysisResult {
    const resumeLower = resumeText.toLowerCase();
    const jobKeywords = this.extractKeywords(jobDescription + ' ' + jobTitle);
    const matched = jobKeywords.filter((kw) => resumeLower.includes(kw.toLowerCase()));
    const missing = jobKeywords.filter((kw) => !resumeLower.includes(kw.toLowerCase())).slice(0, 12);

    const matchPct = jobKeywords.length ? Math.round((matched.length / jobKeywords.length) * 100) : 50;
    const hasEmail = /@/.test(resumeText);
    const hasPhone = /\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/.test(resumeText);
    const hasExperience = /experience|work history|employment/i.test(resumeText);
    const hasEducation = /education|degree|university|bachelor|master/i.test(resumeText);
    const hasSkills = /skills|technologies|proficient|expertise/i.test(resumeText);

    const sectionScores = {
      formatting: (hasEmail ? 25 : 0) + (hasPhone ? 25 : 0) + (resumeText.length > 500 ? 25 : 10) + 25,
      skills: hasSkills ? Math.min(100, 40 + matched.length * 5) : 30,
      experience: hasExperience ? Math.min(100, 50 + matched.length * 3) : 25,
      education: hasEducation ? 85 : 40,
    };

    const atsScore = Math.round(
      (sectionScores.formatting + sectionScores.skills + sectionScores.experience + sectionScores.education) / 4,
    );

    const suggestions = [
      missing.length > 0
        ? `Add missing keywords: ${missing.slice(0, 5).join(', ')}`
        : 'Strong keyword alignment with job description',
      !hasSkills
        ? 'Add a dedicated Skills section with relevant technologies'
        : 'Expand skills section with job-specific tools',
      !hasExperience
        ? 'Include detailed work experience with quantified achievements'
        : 'Add metrics and impact numbers to experience bullets',
      atsScore < 70
        ? 'Use standard section headings (Experience, Education, Skills) for ATS parsing'
        : 'Resume structure is ATS-friendly',
      `Tailor summary for "${jobTitle}" role`,
    ];

    const result: AnalysisResult = {
      atsScore,
      jobMatchScore: matchPct,
      matchedKeywords: matched.slice(0, 15),
      missingKeywords: missing,
      suggestions,
      aiFeedback: '',
      sectionScores,
    };

    result.aiFeedback = this.buildDynamicFeedback(result, jobTitle);
    return result;
  }

  private extractKeywords(text: string): string[] {
    const techKeywords = [
      'javascript', 'typescript', 'react', 'node', 'nestjs', 'express', 'mongodb', 'mysql',
      'postgresql', 'aws', 'docker', 'kubernetes', 'python', 'java', 'git', 'ci/cd',
      'rest', 'api', 'microservices', 'agile', 'scrum', 'redux', 'next.js', 'tailwind',
      'jwt', 'rbac', 'saas', 'full stack', 'frontend', 'backend', 'graphql', 'redis',
      'leadership', 'communication', 'problem solving', 'teamwork', 'analytical',
    ];
    const textLower = text.toLowerCase();
    const found = techKeywords.filter((kw) => textLower.includes(kw));

    const words = textLower
      .replace(/[^a-z0-9\s+#.]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 4);
    const freq = new Map<string, number>();
    words.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
    const topWords = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([w]) => w);

    return [...new Set([...found, ...topWords])].slice(0, 25);
  }
}
