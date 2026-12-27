import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ListQuery, listDocuments } from "../common/list-query";
import { AppointmentTypeEntity } from "./schemas/appointment-type.schema";
import { LabTestEntity } from "./schemas/lab-test.schema";
import { PaymentMethodEntity } from "./schemas/payment-method.schema";
import { PrescriptionTemplateEntity } from "./schemas/prescription-template.schema";
import { SpeciesBreedEntity } from "./schemas/species-breed.schema";
import { SurgeryPackageEntity } from "./schemas/surgery-package.schema";

export type MasterDataKey =
  | "appointmentTypes"
  | "prescriptionTemplates"
  | "surgeryPackages"
  | "labTests"
  | "speciesBreeds"
  | "paymentMethods";

const searchFields: Record<MasterDataKey, string[]> = {
  appointmentTypes: ["name"],
  prescriptionTemplates: [
    "templateName",
    "diagnosis",
    "generalInstructions",
    "medicineItems.medicineName",
  ],
  surgeryPackages: [
    "surgeryName",
    "category",
    "preSurgeryNotes",
    "postSurgeryInstructions",
  ],
  labTests: ["testName", "sampleType", "description"],
  speciesBreeds: ["speciesName", "breedName"],
  paymentMethods: ["name"],
};

@Injectable()
export class MasterDataService {
  constructor(
    @InjectModel(AppointmentTypeEntity.name)
    private readonly appointmentTypeModel: Model<Record<string, unknown>>,
    @InjectModel(PrescriptionTemplateEntity.name)
    private readonly prescriptionTemplateModel: Model<Record<string, unknown>>,
    @InjectModel(SurgeryPackageEntity.name)
    private readonly surgeryPackageModel: Model<Record<string, unknown>>,
    @InjectModel(LabTestEntity.name)
    private readonly labTestModel: Model<Record<string, unknown>>,
    @InjectModel(SpeciesBreedEntity.name)
    private readonly speciesBreedModel: Model<Record<string, unknown>>,
    @InjectModel(PaymentMethodEntity.name)
    private readonly paymentMethodModel: Model<Record<string, unknown>>,
  ) {}

  findAll(key: MasterDataKey, query: ListQuery) {
    return listDocuments(this.modelFor(key), query, searchFields[key]);
  }

  async findOne(key: MasterDataKey, id: string) {
    const item = await this.modelFor(key)
      .findOne({ _id: id, deletedAt: null })
      .exec();
    if (!item) throw new NotFoundException("Master data item not found");
    return item;
  }

  create(key: MasterDataKey, payload: object) {
    const item = new (this.modelFor(key))({ ...payload, deletedAt: null });
    return item.save();
  }

  async update(key: MasterDataKey, id: string, payload: object) {
    const item = await this.modelFor(key)
      .findOneAndUpdate({ _id: id, deletedAt: null }, payload, {
        returnDocument: "after",
      })
      .exec();
    if (!item) throw new NotFoundException("Master data item not found");
    return item;
  }

  async remove(key: MasterDataKey, id: string) {
    const item = await this.modelFor(key)
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { active: false, deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .exec();
    if (!item) throw new NotFoundException("Master data item not found");
    return item;
  }

  private modelFor(key: MasterDataKey): Model<Record<string, unknown>> {
    const models: Record<MasterDataKey, Model<Record<string, unknown>>> = {
      appointmentTypes: this.appointmentTypeModel,
      prescriptionTemplates: this.prescriptionTemplateModel,
      surgeryPackages: this.surgeryPackageModel,
      labTests: this.labTestModel,
      speciesBreeds: this.speciesBreedModel,
      paymentMethods: this.paymentMethodModel,
    };
    return models[key];
  }
}
