import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { Visit } from "@vet-demo/shared";

export type VisitDocument = VisitEntity & Document;

@Schema({ timestamps: true })
export class VisitEntity implements Omit<
  Visit,
  "id" | "createdAt" | "updatedAt" | "visitDate" | "followUpDate"
> {
  @Prop({ required: true, unique: true })
  visitNo: string;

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

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: "AppointmentEntity",
    default: null,
  })
  appointmentId?: string | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "User", default: null })
  clinicianId?: string | null;

  @Prop({ required: true })
  visitDate: Date;

  @Prop({ required: true })
  reason: string;

  @Prop({ default: "" })
  symptoms: string;

  @Prop({ default: "" })
  diagnosis: string;

  @Prop({ type: Number, default: null })
  weightAtVisit: number | null;

  @Prop({ default: "" })
  temperature: string;

  @Prop({ default: "" })
  notes: string;

  @Prop({ default: "" })
  treatmentSummary: string;

  @Prop({
    type: [MongooseSchema.Types.ObjectId],
    ref: "PrescriptionEntity",
    default: [],
  })
  prescriptionIds: string[];

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: "InvoiceEntity",
    default: null,
  })
  invoiceId?: string | null;

  @Prop({
    required: true,
    enum: ["Open", "Completed", "Follow-up Needed"],
    default: "Open",
  })
  status: "Open" | "Completed" | "Follow-up Needed";

  @Prop({ type: Date, default: null })
  followUpDate?: Date | null;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const VisitSchema = SchemaFactory.createForClass(VisitEntity);
VisitSchema.index({ patientId: 1, visitDate: -1, deletedAt: 1 });
VisitSchema.index({ customerId: 1, deletedAt: 1 });
VisitSchema.index({
  reason: "text",
  symptoms: "text",
  diagnosis: "text",
  notes: "text",
  treatmentSummary: "text",
});
