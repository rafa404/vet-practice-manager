import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { MedicalRecord } from "@vet-demo/shared";

export type MedicalRecordDocument = MedicalRecordEntity & Document;

@Schema({ timestamps: true })
export class MedicalRecordEntity implements Omit<
  MedicalRecord,
  "id" | "createdAt" | "updatedAt" | "visitDate"
> {
  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "PatientEntity",
  })
  patientId: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "CustomerEntity",
  })
  customerId: string;

  @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: "User" })
  clinicianId: string;

  @Prop({ required: true })
  recordType: string;

  @Prop({ required: true })
  summary: string;

  @Prop()
  diagnosis?: string;

  @Prop()
  notes: string;

  @Prop([String])
  attachments: string[];

  @Prop({ required: true })
  visitDate: Date;

  @Prop({
    required: true,
    enum: ["Draft", "Final", "Amended"],
    default: "Draft",
  })
  status: "Draft" | "Final" | "Amended";

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const MedicalRecordSchema =
  SchemaFactory.createForClass(MedicalRecordEntity);
MedicalRecordSchema.index({ patientId: 1, visitDate: -1, deletedAt: 1 });
MedicalRecordSchema.index({ customerId: 1, deletedAt: 1 });
MedicalRecordSchema.index({
  summary: "text",
  diagnosis: "text",
  notes: "text",
  recordType: "text",
});
