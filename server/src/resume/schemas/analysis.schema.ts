import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Analysis extends Document {
  @Prop({ required: true })
  fileName!: string;

  @Prop({ required: true })
  jobTitle!: string;

  @Prop()
  jobDescription!: string;

  @Prop({ required: true })
  resumeText!: string;

  @Prop({ required: true })
  atsScore!: number;

  @Prop({ type: [String], default: [] })
  matchedKeywords!: string[];

  @Prop({ type: [String], default: [] })
  missingKeywords!: string[];

  @Prop({ type: [String], default: [] })
  suggestions!: string[];

  @Prop()
  aiFeedback!: string;

  @Prop({ required: true })
  jobMatchScore!: number;

  @Prop({ type: Object })
  sectionScores!: Record<string, number>;
}

export const AnalysisSchema = SchemaFactory.createForClass(Analysis);
AnalysisSchema.index({ createdAt: -1 });
