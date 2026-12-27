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
import { CreateAppointmentDto, UpdateAppointmentDto } from "../common/api-dtos";
import { AppointmentsService } from "./appointments.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("appointments")
export class AppointmentsController {
  constructor(private readonly service: AppointmentsService) {}

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Post()
  create(@Body() createDto: CreateAppointmentDto) {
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

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdateAppointmentDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Clinician, UserRole.Receptionist)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
