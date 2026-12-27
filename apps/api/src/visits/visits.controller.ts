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
import { CreateVisitDto, UpdateVisitDto } from "../common/api-dtos";
import { VisitsService } from "./visits.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class VisitsController {
  constructor(private readonly service: VisitsService) {}

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Post("visits")
  create(@Body() createDto: CreateVisitDto) {
    return this.service.create(createDto);
  }

  @Get("visits")
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll(query);
  }

  @Get("visits/:id")
  findOne(@Param("id") id: string) {
    return this.service.findOne(id);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Patch("visits/:id")
  update(@Param("id") id: string, @Body() updateDto: UpdateVisitDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Delete("visits/:id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }

  @Get("patients/:id/visits")
  findForPatient(@Param("id") id: string) {
    return this.service.findForPatient(id);
  }

  @Get("customers/:id/visits")
  findForCustomer(@Param("id") id: string) {
    return this.service.findForCustomer(id);
  }
}
