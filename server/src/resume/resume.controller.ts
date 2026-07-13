import {
  Controller, Post, Get, Param, Body, UploadedFile,
  UseInterceptors, Res, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Response } from 'express';
import { ResumeService } from './resume.service';
import { AnalyzeDto } from './dto/analyze.dto';

@Controller('resume')
export class ResumeController {
  constructor(private resumeService: ResumeService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'CareerCipher API' };
  }

  @Post('analyze')
  @UseInterceptors(FileInterceptor('resume', {
    storage: diskStorage({
      destination: './uploads',
      filename: (_req, file, cb) => cb(null, `${Date.now()}${extname(file.originalname)}`),
    }),
    fileFilter: (_req, file, cb) => {
      if (file.mimetype !== 'application/pdf') {
        return cb(new BadRequestException('Only PDF files are allowed') as unknown as Error, false);
      }
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 },
  }))
  async analyze(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: AnalyzeDto,
  ) {
    if (!file) throw new BadRequestException('Resume PDF is required');
    const analysis = await this.resumeService.analyze(file, dto);
    return analysis;
  }

  @Get('history')
  async history() {
    return this.resumeService.findAll();
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.resumeService.findOne(id);
  }

  @Get(':id/report')
  async downloadReport(@Param('id') id: string, @Res() res: Response) {
    const analysis = await this.resumeService.findOne(id);
    const pdf = await this.resumeService.generatePdfReport(analysis);
    const safeName = analysis.jobTitle.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'report';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="resume-report-${safeName}.pdf"`);
    res.send(pdf);
  }
}
