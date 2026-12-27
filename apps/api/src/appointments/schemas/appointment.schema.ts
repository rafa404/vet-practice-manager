import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { Appointment } from "@vet-demo/shared";

export type AppointmentDocument = AppointmentEntity & Document;

@Schema({ timestamps: true })
export class AppointmentEntity implements Omit<
  Appointment,
  "id" | "createdAt" | "updatedAt" | "date"
> {
  @Prop()
  scheduleId: string;

  @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: "User" })
  clinicianId: string;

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

  @Prop()
  locationId: string;

  @Prop({ required: true })
  date: Date;

  @Prop({ required: true })
  startTime: string;

  @Prop({ required: true })
  endTime: string;

  @Prop({ required: true })
  appointmentType: string;

  @Prop({
    required: true,
    enum: [
      "Pending",
      "Confirmed",
      "Arrived",
      "In Progress",
      "Completed",
      "Cancelled",
    ],
    default: "Pending",
  })
  status:
    | "Pending"
    | "Confirmed"
    | "Arrived"
    | "In Progress"
    | "Completed"
    | "Cancelled";

  @Prop()
  reason: string;

  @Prop()
  notes: string;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const AppointmentSchema =
  SchemaFactory.createForClass(AppointmentEntity);
AppointmentSchema.index({ date: 1, startTime: 1, deletedAt: 1 });
AppointmentSchema.index({ patientId: 1, date: -1, deletedAt: 1 });
AppointmentSchema.index({ customerId: 1, deletedAt: 1 });
AppointmentSchema.index({
  appointmentType: "text",
  reason: "text",
  notes: "text",
});
