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
import { CreatePatientDto, UpdatePatientDto } from "../common/api-dtos";
import { PatientsService } from "./patients.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("patients")
export class PatientsController {
  constructor(private readonly service: PatientsService) {}

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Post()
  create(@Body() createDto: CreatePatientDto) {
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

  @Get(":id/summary")
  getSummary(@Param("id") id: string) {
    return this.service.getSummary(id);
  }

  @Get(":id/medical-records")
  findMedicalRecords(@Param("id") id: string) {
    return this.service.findMedicalRecords(id);
  }

  @Get(":id/prescriptions")
  findPrescriptions(@Param("id") id: string) {
    return this.service.findPrescriptions(id);
  }

  @Get(":id/appointments")
  findAppointments(@Param("id") id: string) {
    return this.service.findAppointments(id);
  }

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdatePatientDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
