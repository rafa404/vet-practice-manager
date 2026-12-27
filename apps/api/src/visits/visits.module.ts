import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { VisitsController } from "./visits.controller";
import { VisitsService } from "./visits.service";
import { VisitEntity, VisitSchema } from "./schemas/visit.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VisitEntity.name, schema: VisitSchema },
    ]),
  ],
  controllers: [VisitsController],
  providers: [VisitsService],
  exports: [VisitsService],
})
export class VisitsModule {}
