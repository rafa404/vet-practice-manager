import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import {
  CustomerEntity,
  CustomerSchema,
} from "../customers/schemas/customer.schema";
import {
  PatientEntity,
  PatientSchema,
} from "../patients/schemas/patient.schema";
import {
  AppointmentEntity,
  AppointmentSchema,
} from "../appointments/schemas/appointment.schema";
import {
  ProductEntity,
  ProductSchema,
} from "../products/schemas/product.schema";
import {
  AuditLogEntity,
  AuditLogSchema,
} from "../audit/schemas/audit-log.schema";
import {
  InvoiceEntity,
  InvoiceSchema,
} from "../invoices/schemas/invoice.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CustomerEntity.name, schema: CustomerSchema },
      { name: PatientEntity.name, schema: PatientSchema },
      { name: AppointmentEntity.name, schema: AppointmentSchema },
      { name: ProductEntity.name, schema: ProductSchema },
      { name: AuditLogEntity.name, schema: AuditLogSchema },
      { name: InvoiceEntity.name, schema: InvoiceSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
