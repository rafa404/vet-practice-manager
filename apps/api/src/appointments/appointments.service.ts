import type {
  CreateAppointmentDto,
  UpdateAppointmentDto,
} from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  AppointmentEntity,
  AppointmentDocument,
} from "./schemas/appointment.schema";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectModel(AppointmentEntity.name)
    private model: Model<AppointmentDocument>,
  ) {}

  async create(createDto: CreateAppointmentDto) {
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    return listDocuments(
      this.model,
      query,
      ["appointmentType", "status", "reason", "notes"],
      {},
      ["patientId", "customerId", "clinicianId"],
    );
  }

  async findOne(id: string) {
    const item = await this.model
      .findOne({ _id: id, deletedAt: null })
      .populate("patientId customerId clinicianId")
      .exec();
    if (!item) throw new NotFoundException("Appointment not found");
    return item;
  }

  async update(id: string, updateDto: UpdateAppointmentDto) {
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .populate("patientId customerId clinicianId")
      .exec();
    if (!updated) throw new NotFoundException("Appointment not found");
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
    if (!deleted) throw new NotFoundException("Appointment not found");
    return deleted;
  }
}
