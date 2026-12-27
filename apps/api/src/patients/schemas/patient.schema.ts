import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { Patient } from "@vet-demo/shared";

export type PatientDocument = PatientEntity & Document;

@Schema({ timestamps: true })
export class PatientEntity implements Omit<
  Patient,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop()
  patientCode: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "CustomerEntity",
  })
  customerId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  species: string;

  @Prop()
  breed: string;

  @Prop({ required: true, enum: ["Male", "Female", "Unknown"] })
  sex: "Male" | "Female" | "Unknown";

  @Prop()
  color: string;

  @Prop()
  age: string;

  @Prop()
  dateOfBirth?: Date;

  @Prop()
  weight: number;

  @Prop({ default: true })
  active: boolean;

  @Prop([String])
  alerts: string[];

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const PatientSchema = SchemaFactory.createForClass(PatientEntity);
PatientSchema.index({ patientCode: 1 }, { unique: true, sparse: true });
PatientSchema.index({
  name: "text",
  species: "text",
  breed: "text",
  patientCode: "text",
});
PatientSchema.index({ customerId: 1, deletedAt: 1 });
