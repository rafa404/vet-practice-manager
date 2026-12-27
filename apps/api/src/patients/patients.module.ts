import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { PatientsController } from "./patients.controller";
import { PatientsService } from "./patients.service";
import { PatientEntity, PatientSchema } from "./schemas/patient.schema";
import {
  MedicalRecordEntity,
  MedicalRecordSchema,
} from "../medical-records/schemas/medical-record.schema";
import {
  AppointmentEntity,
  AppointmentSchema,
} from "../appointments/schemas/appointment.schema";
import {
  PrescriptionEntity,
  PrescriptionSchema,
} from "../prescriptions/schemas/prescription.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PatientEntity.name, schema: PatientSchema },
      { name: MedicalRecordEntity.name, schema: MedicalRecordSchema },
      { name: AppointmentEntity.name, schema: AppointmentSchema },
      { name: PrescriptionEntity.name, schema: PrescriptionSchema },
    ]),
  ],
  controllers: [PatientsController],
  providers: [PatientsService],
  exports: [PatientsService],
})
export class PatientsModule {}
