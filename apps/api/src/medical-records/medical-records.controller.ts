import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
} from "@nestjs/common";
import { UserRole } from "@vet-demo/shared";
import {
  CreateMedicalRecordDto,
  UpdateMedicalRecordDto,
} from "../common/api-dtos";
import { MedicalRecordsService } from "./medical-records.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("medical-records")
export class MedicalRecordsController {
  constructor(private readonly service: MedicalRecordsService) {}

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Post()
  create(@Body() createDto: CreateMedicalRecordDto) {
    return this.service.create(createDto);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne(id);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdateMedicalRecordDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
