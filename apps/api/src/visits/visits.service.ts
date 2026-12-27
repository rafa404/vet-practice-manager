import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import type { CreateVisitDto, UpdateVisitDto } from "../common/api-dtos";
import { ListQuery, listDocuments } from "../common/list-query";
import { VisitDocument, VisitEntity } from "./schemas/visit.schema";

@Injectable()
export class VisitsService {
  constructor(
    @InjectModel(VisitEntity.name) private readonly model: Model<VisitDocument>,
  ) {}

  async create(createDto: CreateVisitDto) {
    const visitNo = await this.nextVisitNo();
    const created = new this.model({
      ...createDto,
      visitNo,
      deletedAt: null,
    });
    return created.save();
  }

  async findAll(query: ListQuery = {}) {
    return listDocuments(
      this.model,
      query,
      [
        "visitNo",
        "reason",
        "symptoms",
        "diagnosis",
        "notes",
        "treatmentSummary",
      ],
      {},
      ["patientId", "customerId", "clinicianId", "appointmentId", "invoiceId"],
    );
  }

  async findOne(id: string) {
    const item = await this.model
      .findOne({ _id: id, deletedAt: null })
      .populate("patientId customerId clinicianId appointmentId invoiceId")
      .exec();
    if (!item) throw new NotFoundException("Visit not found");
    return item;
  }

  async update(id: string, updateDto: UpdateVisitDto) {
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .populate("patientId customerId clinicianId appointmentId invoiceId")
      .exec();
    if (!updated) throw new NotFoundException("Visit not found");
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
    if (!deleted) throw new NotFoundException("Visit not found");
    return deleted;
  }

  async findForPatient(patientId: string) {
    return this.model
      .find({ patientId, deletedAt: null })
      .sort({ visitDate: -1, createdAt: -1 })
      .populate("patientId customerId clinicianId appointmentId invoiceId")
      .exec();
  }

  async findForCustomer(customerId: string) {
    return this.model
      .find({ customerId, deletedAt: null })
      .sort({ visitDate: -1, createdAt: -1 })
      .populate("patientId customerId clinicianId appointmentId invoiceId")
      .exec();
  }

  private async nextVisitNo(): Promise<string> {
    const count = await this.model.countDocuments().exec();
    return `VIS-${String(count + 1).padStart(4, "0")}`;
  }
}
