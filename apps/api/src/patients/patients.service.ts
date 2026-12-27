import type { CreatePatientDto, UpdatePatientDto } from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { PatientEntity, PatientDocument } from "./schemas/patient.schema";
import { ListQuery, listDocuments } from "../common/list-query";
import {
  MedicalRecordDocument,
  MedicalRecordEntity,
} from "../medical-records/schemas/medical-record.schema";
import {
  AppointmentDocument,
  AppointmentEntity,
} from "../appointments/schemas/appointment.schema";
import {
  PrescriptionDocument,
  PrescriptionEntity,
} from "../prescriptions/schemas/prescription.schema";

@Injectable()
export class PatientsService {
  constructor(
    @InjectModel(PatientEntity.name) private model: Model<PatientDocument>,
    @InjectModel(MedicalRecordEntity.name)
    private medicalRecordModel: Model<MedicalRecordDocument>,
    @InjectModel(AppointmentEntity.name)
    private appointmentModel: Model<AppointmentDocument>,
    @InjectModel(PrescriptionEntity.name)
    private prescriptionModel: Model<PrescriptionDocument>,
  ) {}

  async create(createDto: CreatePatientDto) {
    if (!createDto.patientCode || createDto.patientCode.trim() === "") {
      createDto.patientCode = await this.generatePatientCode();
    }
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    return listDocuments(
      this.model,
      query,
      ["patientCode", "name", "species", "breed", "age"],
      {},
      ["customerId"],
    );
  }

  async findOne(id: string) {
    const item = await this.model
      .findOne({ _id: id, deletedAt: null })
      .populate("customerId")
      .exec();
    if (!item) throw new NotFoundException("Patient not found");
    return item;
  }

  async update(id: string, updateDto: UpdatePatientDto) {
    if (updateDto.patientCode === "") {
      delete updateDto.patientCode;
    }
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .exec();
    if (!updated) throw new NotFoundException("Patient not found");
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
    if (!deleted) throw new NotFoundException("Patient not found");
    return deleted;
  }

  async getSummary(patientId: string) {
    const patient = await this.model
      .findOne({ _id: patientId, deletedAt: null })
      .populate("customerId")
      .exec();
    if (!patient) throw new NotFoundException("Patient not found");

    const customerId = patient.customerId;

    // Get owner details
    const owner = await this.model.db
      .model<{ name: string; customerCode: string }>("CustomerEntity")
      .findOne({ _id: customerId, deletedAt: null })
      .exec();

    // Get other pets belonging to owner
    const otherPets = await this.model
      .find({ customerId, _id: { $ne: patientId }, deletedAt: null })
      .exec();

    // Get patient-specific visits
    const visits = await this.model.db
      .model<{ visitDate: Date }>("VisitEntity")
      .find({ patientId, deletedAt: null })
      .sort({ visitDate: -1 })
      .exec();

    // Get medical records
    const medicalRecords = await this.medicalRecordModel
      .find({ patientId, deletedAt: null })
      .sort({ visitDate: -1 })
      .exec();

    // Get prescriptions
    const prescriptions = await this.prescriptionModel
      .find({ patientId, deletedAt: null })
      .sort({ issuedAt: -1, createdAt: -1 })
      .exec();

    // Get appointments
    const appointments = await this.appointmentModel
      .find({ patientId, deletedAt: null })
      .sort({ date: -1 })
      .exec();

    // Get invoices
    const invoices = await this.model.db
      .model<{ paidAmount: number; dueAmount: number; total: number }>(
        "InvoiceEntity",
      )
      .find({ patientId, deletedAt: null })
      .sort({ createdAt: -1 })
      .exec();

    // Calculate patient financial summary
    let totalSpent = 0;
    let totalPaid = 0;
    let totalDue = 0;
    for (const inv of invoices) {
      totalSpent += inv.total || 0;
      totalPaid += inv.paidAmount || 0;
      totalDue += inv.dueAmount || 0;
    }

    return {
      patient,
      owner,
      otherPets,
      visits,
      medicalRecords,
      prescriptions,
      appointments,
      invoices,
      totalSpent,
      totalPaid,
      totalDue,
      invoicesCount: invoices.length,
    };
  }

  private async generatePatientCode(): Promise<string> {
    let code = "";
    let isUnique = false;
    let index = (await this.model.countDocuments().exec()) + 1;
    while (!isUnique) {
      code = `PAT-${String(index).padStart(4, "0")}`;
      const existing = await this.model.findOne({ patientCode: code }).exec();
      if (!existing) {
        isUnique = true;
      } else {
        index++;
      }
    }
    return code;
  }

  async findMedicalRecords(patientId: string) {
    return this.medicalRecordModel
      .find({ patientId, deletedAt: null })
      .sort({ visitDate: -1 })
      .populate("clinicianId customerId patientId")
      .exec();
  }

  async findPrescriptions(patientId: string) {
    return this.prescriptionModel
      .find({ patientId, deletedAt: null })
      .sort({ issuedAt: -1, createdAt: -1 })
      .populate("clinicianId customerId patientId")
      .exec();
  }

  async findAppointments(patientId: string) {
    return this.appointmentModel
      .find({ patientId, deletedAt: null })
      .sort({ date: -1, startTime: -1 })
      .populate("clinicianId customerId patientId")
      .exec();
  }
}
