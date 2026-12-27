import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { signingKey } from "../runtime";
import { UsersService } from "../users/users.service";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { UserRole } from "@vet-demo/shared";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly users: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: signingKey(),
      algorithms: ["HS256"],
    });
  }

  async validate(payload: {
    sub: string;
    email: string;
    role: UserRole;
    version: number;
  }) {
    if (!Number.isSafeInteger(payload.version))
      throw new UnauthorizedException();
    const current = await this.users
      .findCurrentSession(payload.sub, payload.version)
      .catch(() => null);
    if (
      !current?.active ||
      current.role !== payload.role ||
      current.email !== payload.email
    )
      throw new UnauthorizedException();
    return { id: payload.sub, email: current.email, role: current.role };
  }
}
