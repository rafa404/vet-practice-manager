import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AppointmentTypesController,
  LabTestsController,
  PaymentMethodsController,
  PrescriptionTemplatesController,
  SpeciesBreedsController,
  SurgeryPackagesController,
} from "./master-data.controller";
import { MasterDataService } from "./master-data.service";
import {
  AppointmentTypeEntity,
  AppointmentTypeSchema,
} from "./schemas/appointment-type.schema";
import { LabTestEntity, LabTestSchema } from "./schemas/lab-test.schema";
import {
  PaymentMethodEntity,
  PaymentMethodSchema,
} from "./schemas/payment-method.schema";
import {
  PrescriptionTemplateEntity,
  PrescriptionTemplateSchema,
} from "./schemas/prescription-template.schema";
import {
  SpeciesBreedEntity,
  SpeciesBreedSchema,
} from "./schemas/species-breed.schema";
import {
  SurgeryPackageEntity,
  SurgeryPackageSchema,
} from "./schemas/surgery-package.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AppointmentTypeEntity.name, schema: AppointmentTypeSchema },
      {
        name: PrescriptionTemplateEntity.name,
        schema: PrescriptionTemplateSchema,
      },
      { name: SurgeryPackageEntity.name, schema: SurgeryPackageSchema },
      { name: LabTestEntity.name, schema: LabTestSchema },
      { name: SpeciesBreedEntity.name, schema: SpeciesBreedSchema },
      { name: PaymentMethodEntity.name, schema: PaymentMethodSchema },
    ]),
  ],
  controllers: [
    AppointmentTypesController,
    PrescriptionTemplatesController,
    SurgeryPackagesController,
    LabTestsController,
    SpeciesBreedsController,
    PaymentMethodsController,
  ],
  providers: [MasterDataService],
  exports: [MasterDataService, MongooseModule],
})
export class MasterDataModule {}
