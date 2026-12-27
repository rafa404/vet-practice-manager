import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

export type LabTestDocument = LabTestEntity & Document;

@Schema({ timestamps: true })
export class LabTestEntity {
  @Prop({ required: true, unique: true })
  testName: string;

  @Prop({ default: 0 })
  price: number;

  @Prop()
  sampleType?: string;

  @Prop()
  description?: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const LabTestSchema = SchemaFactory.createForClass(LabTestEntity);
LabTestSchema.index({
  testName: "text",
  sampleType: "text",
  description: "text",
});
LabTestSchema.index({ active: 1, deletedAt: 1 });
