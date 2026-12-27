import type { CreateProductDto, UpdateProductDto } from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ProductEntity, ProductDocument } from "./schemas/product.schema";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(ProductEntity.name) private model: Model<ProductDocument>,
  ) {}

  async create(createDto: CreateProductDto) {
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    return listDocuments(this.model, query, [
      "name",
      "description",
      "type",
      "category",
    ]);
  }

  async findOne(id: string) {
    const item = await this.model.findOne({ _id: id, deletedAt: null }).exec();
    if (!item) throw new NotFoundException("Product not found");
    return item;
  }

  async update(id: string, updateDto: UpdateProductDto) {
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .exec();
    if (!updated) throw new NotFoundException("Product not found");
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
    if (!deleted) throw new NotFoundException("Product not found");
    return deleted;
  }
}
