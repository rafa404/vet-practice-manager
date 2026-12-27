import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { PracticeLocation } from "@vet-demo/shared";

export type PracticeLocationDocument = PracticeLocationEntity & Document;

@Schema({ timestamps: true })
export class PracticeLocationEntity implements Omit<
  PracticeLocation,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop({ required: true })
  name: string;

  @Prop()
  logoPlaceholder?: string;

  @Prop()
  address: string;

  @Prop()
  phone?: string;

  @Prop()
  email?: string;

  @Prop()
  openingHours?: string;

  @Prop()
  prescriptionFooterNote?: string;

  @Prop()
  invoiceFooterNote?: string;

  @Prop({ default: "৳" })
  currencySymbol: string;

  @Prop({ default: "UTC" })
  timezone: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const PracticeLocationSchema = SchemaFactory.createForClass(
  PracticeLocationEntity,
);
PracticeLocationSchema.index({ name: 1 });
