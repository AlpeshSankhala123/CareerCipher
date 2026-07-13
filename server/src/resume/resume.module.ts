import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ResumeController } from './resume.controller';
import { ResumeService } from './resume.service';
import { PdfService } from './pdf.service';
import { AiService } from './ai.service';
import { ReportPdfService } from './report-pdf.service';

import { Analysis, AnalysisSchema } from './schemas/analysis.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Analysis.name, schema: AnalysisSchema }])],
  controllers: [ResumeController],
  providers: [ResumeService, PdfService, AiService, ReportPdfService],
})
export class ResumeModule {}
