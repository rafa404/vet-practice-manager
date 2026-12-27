import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { PrescriptionItem } from "@vet-demo/shared";

export type PrescriptionTemplateDocument = PrescriptionTemplateEntity &
  Document;

@Schema({ _id: false })
export class TemplateMedicineItem implements PrescriptionItem {
  @Prop()
  productId?: string;

  @Prop({ required: true })
  medicineName: string;

  @Prop()
  strength?: string;

  @Prop({ required: true })
  dosage: string;

  @Prop()
  route?: string;

  @Prop({ required: true })
  frequency: string;

  @Prop({ required: true })
  duration: string;

  @Prop({ default: 0 })
  quantity: number;

  @Prop()
  instructions?: string;
}

const TemplateMedicineItemSchema =
  SchemaFactory.createForClass(TemplateMedicineItem);

@Schema({ timestamps: true })
export class PrescriptionTemplateEntity {
  @Prop({ required: true, unique: true })
  templateName: string;

  @Prop()
  diagnosis?: string;

  @Prop({ type: [TemplateMedicineItemSchema], default: [] })
  medicineItems: TemplateMedicineItem[];

  @Prop()
  generalInstructions?: string;

  @Prop({ default: 0 })
  followUpDays: number;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const PrescriptionTemplateSchema = SchemaFactory.createForClass(
  PrescriptionTemplateEntity,
);
PrescriptionTemplateSchema.index({
  templateName: "text",
  diagnosis: "text",
  generalInstructions: "text",
  "medicineItems.medicineName": "text",
});
PrescriptionTemplateSchema.index({ active: 1, deletedAt: 1 });
