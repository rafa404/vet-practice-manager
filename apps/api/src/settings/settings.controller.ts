import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { UserRole } from "@vet-demo/shared";
import {
  UpdateSettingsLocationDto,
  UpdateSettingsProfileDto,
} from "../common/api-dtos";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { SettingsService } from "./settings.service";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("settings")
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get("profile")
  getProfile() {
    return this.settingsService.getProfile();
  }

  @Roles(UserRole.Admin)
  @Patch("profile")
  updateProfile(@Body() body: UpdateSettingsProfileDto) {
    return this.settingsService.updateProfile(body);
  }

  @Get("location")
  getLocation() {
    return this.settingsService.getLocation();
  }

  @Roles(UserRole.Admin)
  @Patch("location")
  updateLocation(@Body() body: UpdateSettingsLocationDto) {
    return this.settingsService.updateLocation(body);
  }
}
