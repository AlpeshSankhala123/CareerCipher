import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Analysis } from './schemas/analysis.schema';
import { AnalyzeDto } from './dto/analyze.dto';
import { PdfService } from './pdf.service';
import { AiService } from './ai.service';
import { ReportPdfService } from './report-pdf.service';
import * as fs from 'fs';

@Injectable()
export class ResumeService {
  constructor(
    @InjectModel(Analysis.name) private analysisModel: Model<Analysis>,
    private pdfService: PdfService,
    private aiService: AiService,
    private reportPdfService: ReportPdfService,
  ) {}

  async analyze(file: Express.Multer.File, dto: AnalyzeDto) {
    const resumeText = await this.pdfService.extractText(file.path);

    const result = await this.aiService.analyze(resumeText, dto.jobTitle, dto.jobDescription);

    const analysis = await this.analysisModel.create({
      fileName: file.originalname,
      jobTitle: dto.jobTitle,
      jobDescription: dto.jobDescription,
      resumeText: resumeText.slice(0, 5000),
      ...result,
    });

    fs.unlinkSync(file.path);
    return analysis;
  }

  async findAll() {
    return this.analysisModel.find().sort({ createdAt: -1 }).limit(20).select('-resumeText');
  }

  async findOne(id: string) {
    const doc = await this.analysisModel.findById(id);
    if (!doc) throw new NotFoundException('Analysis not found');
    return doc;
  }

  async generatePdfReport(analysis: Analysis): Promise<Buffer> {
    return this.reportPdfService.generate(analysis);
  }
}
