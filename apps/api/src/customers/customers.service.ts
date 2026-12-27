import type { CreateCustomerDto, UpdateCustomerDto } from "../common/api-dtos";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CustomerEntity, CustomerDocument } from "./schemas/customer.schema";
import {
  InvoiceEntity,
  InvoiceDocument,
} from "../invoices/schemas/invoice.schema";
import { ListQuery, listDocuments } from "../common/list-query";

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(CustomerEntity.name) private model: Model<CustomerDocument>,
    @InjectModel(InvoiceEntity.name)
    private invoiceModel: Model<InvoiceDocument>,
  ) {}

  async create(createDto: CreateCustomerDto) {
    if (!createDto.customerCode || createDto.customerCode.trim() === "") {
      createDto.customerCode = await this.generateCustomerCode();
    }
    const created = new this.model(createDto);
    created.set("deletedAt", null);
    return created.save();
  }

  async findAll(query: ListQuery) {
    const paginated = await listDocuments(this.model, query, [
      "customerCode",
      "name",
      "phone",
      "email",
      "address",
      "contact",
    ]);
    const customerIds = paginated.data.map((c) => c._id);
    const invoiceDues = await this.invoiceModel.aggregate<{
      _id: import("mongoose").Types.ObjectId;
      totalDue: number;
    }>([
      { $match: { customerId: { $in: customerIds }, deletedAt: null } },
      { $group: { _id: "$customerId", totalDue: { $sum: "$dueAmount" } } },
    ]);
    const dueMap = new Map(
      invoiceDues.map((item) => [item._id.toString(), item.totalDue]),
    );
    const data = paginated.data.map((doc) => ({
      ...doc.toObject(),
      balance: dueMap.get(doc._id.toString()) || 0,
    }));
    return { ...paginated, data };
  }

  async findOne(id: string) {
    const item = await this.model.findOne({ _id: id, deletedAt: null }).exec();
    if (!item) throw new NotFoundException("Customer not found");
    const invoices = await this.invoiceModel
      .find({ customerId: id, deletedAt: null })
      .select("dueAmount")
      .exec();
    const balance = invoices.reduce(
      (sum, inv) => sum + (inv.dueAmount || 0),
      0,
    );
    return { ...item.toObject(), balance };
  }

  async update(id: string, updateDto: UpdateCustomerDto) {
    if (updateDto.customerCode === "") {
      delete updateDto.customerCode;
    }
    const updated = await this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, updateDto, {
        returnDocument: "after",
      })
      .exec();
    if (!updated) throw new NotFoundException("Customer not found");
    const invoices = await this.invoiceModel
      .find({ customerId: id, deletedAt: null })
      .select("dueAmount")
      .exec();
    const balance = invoices.reduce(
      (sum, inv) => sum + (inv.dueAmount || 0),
      0,
    );
    return { ...updated.toObject(), balance };
  }

  async remove(id: string) {
    const deleted = await this.model
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { active: false, deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .exec();
    if (!deleted) throw new NotFoundException("Customer not found");
    return deleted;
  }

  async getSummary(customerId: string) {
    const customer = await this.model
      .findOne({ _id: customerId, deletedAt: null })
      .exec();
    if (!customer) throw new NotFoundException("Customer not found");

    const patients = await this.model.db
      .model("PatientEntity")
      .find({ customerId, deletedAt: null })
      .exec();

    const visitsCount = await this.model.db
      .model<{ visitDate: Date }>("VisitEntity")
      .countDocuments({ customerId, deletedAt: null })
      .exec();

    const lastVisitDoc = await this.model.db
      .model<{ visitDate: Date }>("VisitEntity")
      .findOne({ customerId, deletedAt: null })
      .sort({ visitDate: -1, createdAt: -1 })
      .exec();
    const lastVisitDate = lastVisitDoc ? lastVisitDoc.visitDate : null;

    const prescriptionsCount = await this.model.db
      .model("PrescriptionEntity")
      .countDocuments({ customerId, deletedAt: null })
      .exec();

    const invoices = await this.invoiceModel
      .find({ customerId, deletedAt: null })
      .sort({ createdAt: -1 })
      .exec();
    const invoicesCount = invoices.length;
    let totalSpent = 0;
    let totalPaid = 0;
    let totalDue = 0;
    for (const inv of invoices) {
      totalSpent += inv.total || 0;
      totalPaid += inv.paidAmount || 0;
      totalDue += inv.dueAmount || 0;
    }
    const latestInvoiceStatus =
      invoices.length > 0 ? invoices[0].paymentStatus : "N/A";

    return {
      owner: customer,
      patients,
      patientsCount: patients.length,
      totalVisits: visitsCount,
      lastVisitDate,
      prescriptionsCount,
      invoicesCount,
      totalSpent,
      totalPaid,
      totalDue,
      latestInvoiceStatus,
    };
  }

  private async generateCustomerCode(): Promise<string> {
    let code = "";
    let isUnique = false;
    let index = (await this.model.countDocuments().exec()) + 1;
    while (!isUnique) {
      code = `CUS-${String(index).padStart(4, "0")}`;
      const existing = await this.model.findOne({ customerCode: code }).exec();
      if (!existing) {
        isUnique = true;
      } else {
        index++;
      }
    }
    return code;
  }
}
