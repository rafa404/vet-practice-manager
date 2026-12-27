import type { CreateRoleDto, UpdateRoleDto } from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { RoleEntity, RoleDocument } from "./schemas/role.schema";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(RoleEntity.name) private model: Model<RoleDocument>,
  ) {}

  async create(createDto: CreateRoleDto) {
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    return listDocuments(this.model, query, ["name", "permissions"]);
  }

  async findOne(id: string) {
    const item = await this.model.findOne({ _id: id, deletedAt: null }).exec();
    if (!item) throw new NotFoundException("Role not found");
    return item;
  }

  async update(id: string, updateDto: UpdateRoleDto) {
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .exec();
    if (!updated) throw new NotFoundException("Role not found");
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.model
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .exec();
    if (!deleted) throw new NotFoundException("Role not found");
    return deleted;
  }
}
