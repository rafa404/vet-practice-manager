import { databaseUri } from "./runtime";
import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { MongooseModule } from "@nestjs/mongoose";
import { UsersModule } from "./users/users.module";
import { RolesModule } from "./roles/roles.module";
import { LocationsModule } from "./locations/locations.module";
import { CustomersModule } from "./customers/customers.module";
import { PatientsModule } from "./patients/patients.module";
import { MedicalRecordsModule } from "./medical-records/medical-records.module";
import { AppointmentsModule } from "./appointments/appointments.module";
import { ProductsModule } from "./products/products.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { PrescriptionsModule } from "./prescriptions/prescriptions.module";
import { SettingsModule } from "./settings/settings.module";
import { ReportsModule } from "./reports/reports.module";
import { MasterDataModule } from "./master-data/master-data.module";
import { InvoicesModule } from "./invoices/invoices.module";
import { VisitsModule } from "./visits/visits.module";

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: databaseUri(),
        retryAttempts: 1,
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    UsersModule,
    RolesModule,
    LocationsModule,
    CustomersModule,
    PatientsModule,
    MedicalRecordsModule,
    AppointmentsModule,
    ProductsModule,
    DashboardModule,
    AuditModule,
    AuthModule,
    PrescriptionsModule,
    SettingsModule,
    ReportsModule,
    MasterDataModule,
    InvoicesModule,
    VisitsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
