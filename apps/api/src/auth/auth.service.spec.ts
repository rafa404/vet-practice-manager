import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import * as bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
const example = randomBytes(24).toString("hex");

describe("AuthService", () => {
  const usersService = {
    findByEmail: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
  } as unknown as UsersService;
  const jwtService = {
    signAsync: jest.fn(),
  } as unknown as JwtService;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("signs in an active seeded admin with a JWT", async () => {
    const signedExample = randomBytes(8).toString("hex");
    const passwordHash = await bcrypt.hash(example, 4);
    jest.spyOn(usersService, "findByEmail").mockResolvedValue({
      _id: { toString: () => "user-1" },
      email: "staff@example.invalid",
      name: "Demo Admin",
      role: "Admin",
      passwordHash,
      active: true,
      deletedAt: null,
    } as never);
    jest.spyOn(jwtService, "signAsync").mockResolvedValue(signedExample);

    const result = await new AuthService(usersService, jwtService).signIn(
      "staff@example.invalid",
      example,
    );

    expect(result).toMatchObject({
      access_token: signedExample,
      user: { email: "staff@example.invalid", role: "Admin" },
    });
  });

  it("rejects invalid passwords", async () => {
    const passwordHash = await bcrypt.hash(example, 4);
    jest.spyOn(usersService, "findByEmail").mockResolvedValue({
      passwordHash,
      active: true,
      deletedAt: null,
    } as never);

    await expect(
      new AuthService(usersService, jwtService).signIn(
        "staff@example.invalid",
        example + "x",
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
