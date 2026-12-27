import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { Prescription, PrescriptionItem } from "@vet-demo/shared";

export type PrescriptionDocument = PrescriptionEntity & Document;

@Schema({ _id: false })
export class PrescriptionItemEntity implements PrescriptionItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "ProductEntity" })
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

export const PrescriptionItemSchema = SchemaFactory.createForClass(
  PrescriptionItemEntity,
);

@Schema({ timestamps: true })
export class PrescriptionEntity implements Omit<
  Prescription,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop({ required: true, unique: true })
  prescriptionNo: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "CustomerEntity",
  })
  customerId: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "PatientEntity",
  })
  patientId: string;

  @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: "User" })
  clinicianId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "AppointmentEntity" })
  appointmentId?: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "MedicalRecordEntity" })
  medicalRecordId?: string;

  @Prop()
  diagnosis?: string;

  @Prop()
  clinicalNotes?: string;

  @Prop({ type: [PrescriptionItemSchema], default: [] })
  items: PrescriptionItemEntity[];

  @Prop()
  generalInstructions?: string;

  @Prop()
  followUpDate?: Date;

  @Prop({
    required: true,
    enum: ["Draft", "Issued", "Cancelled"],
    default: "Draft",
  })
  status: "Draft" | "Issued" | "Cancelled";

  @Prop()
  issuedAt?: Date;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const PrescriptionSchema =
  SchemaFactory.createForClass(PrescriptionEntity);
PrescriptionSchema.index({ patientId: 1, issuedAt: -1, deletedAt: 1 });
PrescriptionSchema.index({ customerId: 1, deletedAt: 1 });
PrescriptionSchema.index({
  prescriptionNo: "text",
  diagnosis: "text",
  clinicalNotes: "text",
  "items.medicineName": "text",
});
