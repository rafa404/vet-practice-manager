import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AppointmentEntity,
  AppointmentSchema,
} from "../appointments/schemas/appointment.schema";
import {
  CustomerEntity,
  CustomerSchema,
} from "../customers/schemas/customer.schema";
import {
  MedicalRecordEntity,
  MedicalRecordSchema,
} from "../medical-records/schemas/medical-record.schema";
import {
  PatientEntity,
  PatientSchema,
} from "../patients/schemas/patient.schema";
import {
  ProductEntity,
  ProductSchema,
} from "../products/schemas/product.schema";
import {
  InvoiceEntity,
  InvoiceSchema,
} from "../invoices/schemas/invoice.schema";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CustomerEntity.name, schema: CustomerSchema },
      { name: PatientEntity.name, schema: PatientSchema },
      { name: MedicalRecordEntity.name, schema: MedicalRecordSchema },
      { name: AppointmentEntity.name, schema: AppointmentSchema },
      { name: ProductEntity.name, schema: ProductSchema },
      { name: InvoiceEntity.name, schema: InvoiceSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
