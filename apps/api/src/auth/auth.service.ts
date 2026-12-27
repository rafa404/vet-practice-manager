import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import type { CreateUserDto } from "../common/api-dtos";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: CreateUserDto) {
    return this.usersService.create(registerDto);
  }

  async signIn(email: string, pass: string): Promise<Record<string, unknown>> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException();
    }
    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException();
    }
    if (!user.active || user.deletedAt) {
      throw new UnauthorizedException();
    }
    const payload = {
      sub: user._id.toString(),
      version: user.sessionVersion,
      email: user.email,
      role: user.role,
    };
    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        _id: user._id.toString(),
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async logout(userId: string) {
    await this.usersService.revokeSessions(userId);
    return { ok: true };
  }

  async me(userId: string) {
    return this.usersService.findOne(userId);
  }
}
