import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  PracticeLocationEntity,
  PracticeLocationSchema,
} from "../locations/schemas/location.schema";
import { SettingsController } from "./settings.controller";
import { SettingsService } from "./settings.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PracticeLocationEntity.name, schema: PracticeLocationSchema },
    ]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
