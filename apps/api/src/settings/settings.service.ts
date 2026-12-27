import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import type {
  UpdateSettingsLocationDto,
  UpdateSettingsProfileDto,
} from "../common/api-dtos";
import {
  PracticeLocationDocument,
  PracticeLocationEntity,
} from "../locations/schemas/location.schema";

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(PracticeLocationEntity.name)
    private readonly locationModel: Model<PracticeLocationDocument>,
  ) {}

  async getProfile() {
    const location = await this.ensureDefaultLocation();
    return {
      clinicName: location.name,
      practiceName: location.name,
      logoPlaceholder: location.logoPlaceholder,
      address: location.address,
      phone: location.phone,
      email: location.email,
      openingHours: location.openingHours,
      prescriptionFooterNote: location.prescriptionFooterNote,
      invoiceFooterNote: location.invoiceFooterNote,
      currencySymbol: location.currencySymbol || "৳",
      timezone: location.timezone,
      apiName: "Fern Paw DBMS API",
      active: location.active,
    };
  }

  async updateProfile(body: UpdateSettingsProfileDto) {
    const location = await this.ensureDefaultLocation();
    const updated = await this.locationModel.findByIdAndUpdate(
      location._id,
      {
        name:
          body.clinicName ?? body.practiceName ?? body.name ?? location.name,
        logoPlaceholder: body.logoPlaceholder ?? location.logoPlaceholder,
        address: body.address ?? location.address,
        phone: body.phone ?? location.phone,
        email: body.email ?? location.email,
        openingHours: body.openingHours ?? location.openingHours,
        prescriptionFooterNote:
          body.prescriptionFooterNote ?? location.prescriptionFooterNote,
        invoiceFooterNote: body.invoiceFooterNote ?? location.invoiceFooterNote,
        currencySymbol: body.currencySymbol ?? location.currencySymbol ?? "৳",
        timezone: body.timezone ?? location.timezone,
      },
      { returnDocument: "after" },
    );
    return {
      clinicName: updated?.name,
      practiceName: updated?.name,
      logoPlaceholder: updated?.logoPlaceholder,
      address: updated?.address,
      phone: updated?.phone,
      email: updated?.email,
      openingHours: updated?.openingHours,
      prescriptionFooterNote: updated?.prescriptionFooterNote,
      invoiceFooterNote: updated?.invoiceFooterNote,
      currencySymbol: updated?.currencySymbol || "৳",
      timezone: updated?.timezone,
      active: updated?.active,
    };
  }

  async getLocation() {
    return this.ensureDefaultLocation();
  }

  async updateLocation(body: UpdateSettingsLocationDto) {
    const location = await this.ensureDefaultLocation();
    return this.locationModel.findByIdAndUpdate(location._id, body, {
      returnDocument: "after",
    });
  }

  private async ensureDefaultLocation() {
    const existing = await this.locationModel
      .findOne({ deletedAt: null })
      .sort({ createdAt: 1 })
      .exec();
    if (existing) return existing;
    return this.locationModel.create({
      name: "Fern Paw Demo",
      address: "Demo site",
      phone: "",
      email: "staff@example.invalid",
      openingHours: "By simulation only",
      prescriptionFooterNote: "Simulation only. Not valid for treatment.",
      invoiceFooterNote: "Example only. No payment due.",
      currencySymbol: "৳",
      timezone: "Asia/Dhaka",
      active: true,
      deletedAt: null,
    });
  }
}
