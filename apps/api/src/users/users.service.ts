import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { User, UserDocument } from "./schemas/user.schema";
import * as bcrypt from "bcrypt";
import type { CreateUserDto, UpdateUserDto } from "../common/api-dtos";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async create(createUserDto: CreateUserDto): Promise<Record<string, unknown>> {
    const salt = await bcrypt.genSalt(12);
    const { password, ...profile } = createUserDto;
    const passwordHash = await bcrypt.hash(password, salt);

    const createdUser = new this.userModel({
      ...profile,
      passwordHash,
      deletedAt: null,
    });
    const saved = await createdUser.save();
    const sanitized = saved.toObject() as unknown as Record<string, unknown>;
    delete sanitized.passwordHash;
    delete sanitized.sessionVersion;
    return sanitized;
  }

  async findAll(query: ListQuery): Promise<unknown> {
    const result = await listDocuments(this.userModel, query, [
      "name",
      "email",
      "role",
      "designation",
    ]);
    return {
      ...result,
      data: result.data.map((user) => {
        const sanitized =
          typeof user.toObject === "function" ? user.toObject() : user;
        delete (sanitized as { passwordHash?: string }).passwordHash;
        return sanitized;
      }),
    };
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userModel
      .findOne({ _id: id, deletedAt: null })
      .select("-passwordHash")
      .exec();
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email, deletedAt: null })
      .select("+passwordHash +sessionVersion")
      .exec();
  }

  async findCurrentSession(id: string, version: number) {
    return this.userModel
      .findOne({
        _id: id,
        deletedAt: null,
        active: true,
        sessionVersion: version,
      })
      .exec();
  }

  async revokeSessions(id: string) {
    await this.userModel.updateOne(
      { _id: id },
      { $inc: { sessionVersion: 1 } },
    );
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const payload = { ...updateUserDto } as Record<string, unknown>;
    if (typeof payload.password === "string" && payload.password) {
      const salt = await bcrypt.genSalt(12);
      payload.passwordHash = await bcrypt.hash(payload.password, salt);
      delete payload.password;
    }
    const revoke = ["role", "email", "passwordHash", "active"].some((k) =>
      Object.hasOwn(payload, k),
    );
    const update = revoke
      ? { $set: payload, $inc: { sessionVersion: 1 } }
      : { $set: payload };
    const updatedUser = await this.userModel
      .findOneAndUpdate({ _id: id, deletedAt: null }, update, {
        returnDocument: "after",
      })
      .select("-passwordHash")
      .exec();
    if (!updatedUser) throw new NotFoundException("User not found");
    return updatedUser;
  }

  async remove(id: string): Promise<User> {
    const deletedUser = await this.userModel
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { active: false, deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .select("-passwordHash")
      .exec();
    if (!deletedUser) throw new NotFoundException("User not found");
    return deletedUser;
  }
}
