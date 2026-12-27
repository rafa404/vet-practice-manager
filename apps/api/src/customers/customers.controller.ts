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
import { CreateCustomerDto, UpdateCustomerDto } from "../common/api-dtos";
import { CustomersService } from "./customers.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("customers")
export class CustomersController {
  constructor(private readonly service: CustomersService) {}

  @Roles(UserRole.Admin, UserRole.Receptionist)
  @Post()
  create(@Body() createDto: CreateCustomerDto) {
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

  @Roles(UserRole.Admin, UserRole.Receptionist)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdateCustomerDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin, UserRole.Receptionist)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
