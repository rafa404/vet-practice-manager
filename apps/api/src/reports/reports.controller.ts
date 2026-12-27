import { Controller, Get, UseGuards } from "@nestjs/common";
import { UserRole } from "@vet-demo/shared";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { ReportsService } from "./reports.service";

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Roles(UserRole.Admin, UserRole.Accountant, UserRole.Viewer)
  @Get("basic")
  getBasic() {
    return this.reportsService.getBasic();
  }
}
