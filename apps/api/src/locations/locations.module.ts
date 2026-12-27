import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { LocationsController } from "./locations.controller";
import { LocationsService } from "./locations.service";
import {
  PracticeLocationEntity,
  PracticeLocationSchema,
} from "./schemas/location.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PracticeLocationEntity.name, schema: PracticeLocationSchema },
    ]),
  ],
  controllers: [LocationsController],
  providers: [LocationsService],
  exports: [LocationsService],
})
export class LocationsModule {}
