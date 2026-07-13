import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class AnalyzeDto {
  @IsString()
  @IsNotEmpty()
  jobTitle!: string;

  @IsString()
  @MinLength(20)
  jobDescription!: string;

  @IsOptional()
  @IsString()
  candidateName?: string;
}
