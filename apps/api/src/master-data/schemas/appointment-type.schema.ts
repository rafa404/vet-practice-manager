import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { AppointmentType } from "@vet-demo/shared";

export type AppointmentTypeDocument = AppointmentTypeEntity & Document;

@Schema({ timestamps: true })
export class AppointmentTypeEntity implements Omit<
  AppointmentType,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ default: 30 })
  defaultDurationMinutes: number;

  @Prop({ default: 0 })
  defaultFee: number;

  @Prop({ default: "#2563eb" })
  color: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const AppointmentTypeSchema = SchemaFactory.createForClass(
  AppointmentTypeEntity,
);
AppointmentTypeSchema.index({ name: "text" });
AppointmentTypeSchema.index({ active: 1, deletedAt: 1 });
