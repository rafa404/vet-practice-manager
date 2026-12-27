import type { CreateLocationDto, UpdateLocationDto } from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  PracticeLocationEntity,
  PracticeLocationDocument,
} from "./schemas/location.schema";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class LocationsService {
  constructor(
    @InjectModel(PracticeLocationEntity.name)
    private model: Model<PracticeLocationDocument>,
  ) {}

  async create(createDto: CreateLocationDto) {
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    return listDocuments(this.model, query, ["name", "address", "timezone"]);
  }

  async findOne(id: string) {
    const item = await this.model.findOne({ _id: id, deletedAt: null }).exec();
    if (!item) throw new NotFoundException("Location not found");
    return item;
  }

  async update(id: string, updateDto: UpdateLocationDto) {
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .exec();
    if (!updated) throw new NotFoundException("Location not found");
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.model
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { active: false, deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .exec();
    if (!deleted) throw new NotFoundException("Location not found");
    return deleted;
  }
}
