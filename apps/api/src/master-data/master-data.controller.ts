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
  CreateAppointmentTypeDto,
  CreateLabTestDto,
  CreatePaymentMethodDto,
  CreatePrescriptionTemplateDto,
  CreateSpeciesBreedDto,
  CreateSurgeryPackageDto,
  UpdateAppointmentTypeDto,
  UpdateLabTestDto,
  UpdatePaymentMethodDto,
  UpdatePrescriptionTemplateDto,
  UpdateSpeciesBreedDto,
  UpdateSurgeryPackageDto,
} from "../common/api-dtos";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { MasterDataService } from "./master-data.service";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("appointment-types")
export class AppointmentTypesController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() body: CreateAppointmentTypeDto) {
    return this.service.create("appointmentTypes", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("appointmentTypes", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("appointmentTypes", id);
  }

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateAppointmentTypeDto) {
    return this.service.update("appointmentTypes", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("appointmentTypes", id);
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("prescription-templates")
export class PrescriptionTemplatesController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Post()
  create(@Body() body: CreatePrescriptionTemplateDto) {
    return this.service.create("prescriptionTemplates", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("prescriptionTemplates", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("prescriptionTemplates", id);
  }

  @Roles(UserRole.Admin, UserRole.Clinician)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdatePrescriptionTemplateDto) {
    return this.service.update("prescriptionTemplates", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("prescriptionTemplates", id);
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("surgery-packages")
export class SurgeryPackagesController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() body: CreateSurgeryPackageDto) {
    return this.service.create("surgeryPackages", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("surgeryPackages", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("surgeryPackages", id);
  }

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateSurgeryPackageDto) {
    return this.service.update("surgeryPackages", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("surgeryPackages", id);
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("lab-tests")
export class LabTestsController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() body: CreateLabTestDto) {
    return this.service.create("labTests", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("labTests", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("labTests", id);
  }

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateLabTestDto) {
    return this.service.update("labTests", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("labTests", id);
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("species-breeds")
export class SpeciesBreedsController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() body: CreateSpeciesBreedDto) {
    return this.service.create("speciesBreeds", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("speciesBreeds", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("speciesBreeds", id);
  }

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdateSpeciesBreedDto) {
    return this.service.update("speciesBreeds", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("speciesBreeds", id);
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("payment-methods")
export class PaymentMethodsController {
  constructor(private readonly service: MasterDataService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() body: CreatePaymentMethodDto) {
    return this.service.create("paymentMethods", body);
  }

  @Get()
  findAll(@Query() query: Record<string, string>) {
    return this.service.findAll("paymentMethods", query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.service.findOne("paymentMethods", id);
  }

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: UpdatePaymentMethodDto) {
    return this.service.update("paymentMethods", id, body);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove("paymentMethods", id);
  }
}
