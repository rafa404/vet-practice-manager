import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { UserRole } from "@vet-demo/shared";
import {
  CreatePrescriptionDto,
  UpdatePrescriptionDto,
} from "../common/api-dtos";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { PrescriptionsService } from "./prescriptions.service";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("prescriptions")
export class PrescriptionsController {
  constructor(private readonly service: PrescriptionsService) {}

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Post()
  create(@Body() createDto: CreatePrescriptionDto) {
    return this.service.create(createDto);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll(query);
  }

  @Get(":id/print")
  findPrint(@Param("id") id: string) {
    return this.service.findPrint(id);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne(id);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdatePrescriptionDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
