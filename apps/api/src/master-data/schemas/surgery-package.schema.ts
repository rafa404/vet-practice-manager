import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

export type SurgeryPackageDocument = SurgeryPackageEntity & Document;

@Schema({ timestamps: true })
export class SurgeryPackageEntity {
  @Prop({ required: true, unique: true })
  surgeryName: string;

  @Prop()
  category?: string;

  @Prop({ default: 0 })
  basePrice: number;

  @Prop({ type: [String], default: [] })
  requiredTests: string[];

  @Prop({ type: [String], default: [] })
  includedMedicines: string[];

  @Prop()
  preSurgeryNotes?: string;

  @Prop()
  postSurgeryInstructions?: string;

  @Prop()
  estimatedDuration?: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const SurgeryPackageSchema =
  SchemaFactory.createForClass(SurgeryPackageEntity);
SurgeryPackageSchema.index({
  surgeryName: "text",
  category: "text",
  preSurgeryNotes: "text",
  postSurgeryInstructions: "text",
});
SurgeryPackageSchema.index({ active: 1, deletedAt: 1 });
