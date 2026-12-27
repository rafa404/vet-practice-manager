import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AppointmentsController } from "./appointments.controller";
import { AppointmentsService } from "./appointments.service";
import {
  AppointmentEntity,
  AppointmentSchema,
} from "./schemas/appointment.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AppointmentEntity.name, schema: AppointmentSchema },
    ]),
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
