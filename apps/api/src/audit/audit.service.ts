import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ListQuery, listDocuments } from "../common/list-query";
import { AuditLogDocument, AuditLogEntity } from "./schemas/audit-log.schema";

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(AuditLogEntity.name)
    private readonly model: Model<AuditLogDocument>,
  ) {}

  findAll(query: ListQuery) {
    return listDocuments(this.model, query, ["actorName", "action", "entity"]);
  }

  create(entry: Partial<AuditLogEntity>) {
    return this.model.create(entry);
  }
}
