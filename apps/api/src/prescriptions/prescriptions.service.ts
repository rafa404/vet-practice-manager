import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import type {
  CreatePrescriptionDto,
  UpdatePrescriptionDto,
} from "../common/api-dtos";
import { ListQuery, listDocuments } from "../common/list-query";
import {
  PracticeLocationDocument,
  PracticeLocationEntity,
} from "../locations/schemas/location.schema";
import {
  PrescriptionDocument,
  PrescriptionEntity,
} from "./schemas/prescription.schema";

@Injectable()
export class PrescriptionsService {
  constructor(
    @InjectModel(PrescriptionEntity.name)
    private readonly model: Model<PrescriptionDocument>,
    @InjectModel(PracticeLocationEntity.name)
    private readonly locationModel: Model<PracticeLocationDocument>,
  ) {}

  async create(createDto: CreatePrescriptionDto) {
    const prescriptionNo = await this.nextPrescriptionNo();
    const status = createDto.status === "Issued" ? "Issued" : "Draft";
    const created = new this.model({
      ...createDto,
      prescriptionNo,
      status,
      issuedAt: status === "Issued" ? new Date() : undefined,
      deletedAt: null,
    });
    return created.save();
  }

  async findAll(query: ListQuery = {}) {
    return listDocuments(
      this.model,
      query,
      ["prescriptionNo", "diagnosis", "clinicalNotes", "items.medicineName"],
      {},
      [
        "customerId",
        "patientId",
        "clinicianId",
        "appointmentId",
        "medicalRecordId",
      ],
    );
  }

  async findOne(id: string) {
    const item = await this.model
      .findOne({ _id: id, deletedAt: null })
      .populate(
        "customerId patientId clinicianId appointmentId medicalRecordId",
      )
      .exec();
    if (!item) throw new NotFoundException("Prescription not found");
    return item;
  }

  async update(id: string, updateDto: UpdatePrescriptionDto) {
    const nextStatus = updateDto.status;
    const updatePayload = {
      ...updateDto,
      ...(nextStatus === "Issued" ? { issuedAt: new Date() } : {}),
    };
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updatePayload, {
        returnDocument: "after",
      })
      .populate(
        "customerId patientId clinicianId appointmentId medicalRecordId",
      )
      .exec();
    if (!updated) throw new NotFoundException("Prescription not found");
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
    if (!deleted) throw new NotFoundException("Prescription not found");
    return deleted;
  }

  async findForPatient(patientId: string) {
    return this.model
      .find({ patientId, deletedAt: null })
      .sort({ issuedAt: -1, createdAt: -1 })
      .populate("customerId patientId clinicianId")
      .exec();
  }

  async findPrint(id: string) {
    const prescription = await this.findOne(id);
    const location = await this.locationModel
      .findOne({ deletedAt: null })
      .sort({ createdAt: 1 })
      .exec();
    return {
      practiceName: location?.name ?? "Fern Paw Demo",
      clinic: {
        name: location?.name ?? "Fern Paw Demo",
        logoPlaceholder: location?.logoPlaceholder,
        address: location?.address,
        phone: location?.phone,
        email: location?.email,
        openingHours: location?.openingHours,
        currencySymbol: location?.currencySymbol || "৳",
        timezone: location?.timezone || "Asia/Dhaka",
      },
      footerNote:
        location?.prescriptionFooterNote ??
        "Use medicines as directed. Return for follow-up if symptoms change.",
      prescription,
    };
  }

  private async nextPrescriptionNo(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.model
      .countDocuments({ prescriptionNo: new RegExp(`^RX-${year}-`) })
      .exec();
    return `RX-${year}-${String(count + 1).padStart(4, "0")}`;
  }
}
