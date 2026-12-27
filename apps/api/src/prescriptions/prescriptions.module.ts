import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { PrescriptionsController } from "./prescriptions.controller";
import { PrescriptionsService } from "./prescriptions.service";
import {
  PracticeLocationEntity,
  PracticeLocationSchema,
} from "../locations/schemas/location.schema";
import {
  PrescriptionEntity,
  PrescriptionSchema,
} from "./schemas/prescription.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PrescriptionEntity.name, schema: PrescriptionSchema },
      { name: PracticeLocationEntity.name, schema: PracticeLocationSchema },
    ]),
  ],
  controllers: [PrescriptionsController],
  providers: [PrescriptionsService],
  exports: [PrescriptionsService, MongooseModule],
})
export class PrescriptionsModule {}
