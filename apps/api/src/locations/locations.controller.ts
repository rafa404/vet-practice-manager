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
import { CreateLocationDto, UpdateLocationDto } from "../common/api-dtos";
import { LocationsService } from "./locations.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("locations")
export class LocationsController {
  constructor(private readonly service: LocationsService) {}

  @Roles(UserRole.Admin)
  @Post()
  create(@Body() createDto: CreateLocationDto) {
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

  @Roles(UserRole.Admin)
  @Patch(":id")
  update(@Param("id") id: string, @Body() updateDto: UpdateLocationDto) {
    return this.service.update(id, updateDto);
  }

  @Roles(UserRole.Admin)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
