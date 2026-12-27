import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import type { CreateInvoiceDto, UpdateInvoiceDto } from "../common/api-dtos";
import { ListQuery, listDocuments } from "../common/list-query";
import { InvoiceDocument, InvoiceEntity } from "./schemas/invoice.schema";

@Injectable()
export class InvoicesService {
  constructor(
    @InjectModel(InvoiceEntity.name)
    private readonly model: Model<InvoiceDocument>,
  ) {}

  async create(createDto: CreateInvoiceDto) {
    const invoiceNo = await this.nextInvoiceNo();
    const totals = this.calculateTotals(createDto);
    const created = new this.model({
      ...createDto,
      ...totals,
      invoiceNo,
      deletedAt: null,
    });
    return created.save();
  }

  findAll(query: ListQuery) {
    return listDocuments(
      this.model,
      query,
      ["invoiceNo", "paymentMethod", "paymentStatus", "lineItems.description"],
      {},
      ["customerId", "patientId", "appointmentId", "prescriptionId"],
    );
  }

  async findOne(id: string) {
    const invoice = await this.model
      .findOne({ _id: id, deletedAt: null })
      .populate("customerId patientId appointmentId prescriptionId")
      .exec();
    if (!invoice) throw new NotFoundException("Invoice not found");
    return invoice;
  }

  async update(id: string, updateDto: UpdateInvoiceDto) {
    const prior = await this.model.findOne({ _id: id, deletedAt: null }).exec();
    if (!prior) throw new NotFoundException("Invoice not found");
    const totals = this.calculateTotals({
      lineItems:
        updateDto.lineItems ??
        prior.lineItems.map((item) => ({
          description: item.description,
          itemType: item.itemType,
          itemId: item.itemId,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          total: item.total,
        })),
      paidAmount: updateDto.paidAmount ?? prior.paidAmount,
      discount:
        updateDto.discount ??
        (updateDto.discountPercent === undefined ? prior.discount : 0),
      discountPercent: updateDto.discountPercent ?? 0,
    });
    const invoice = await this.model
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { ...updateDto, ...totals },
        { returnDocument: "after" },
      )
      .populate("customerId patientId appointmentId prescriptionId")
      .exec();
    if (!invoice) throw new NotFoundException("Invoice not found");
    return invoice;
  }

  async remove(id: string) {
    const invoice = await this.model
      .findOneAndUpdate(
        { _id: id, deletedAt: null },
        { deletedAt: new Date() },
        { returnDocument: "after" },
      )
      .exec();
    if (!invoice) throw new NotFoundException("Invoice not found");
    return invoice;
  }

  private calculateTotals(payload: CreateInvoiceDto | UpdateInvoiceDto) {
    const lineItems = (payload.lineItems ?? []).map((item) => ({
      ...item,
      total: Number((item.quantity * item.unitPrice).toFixed(2)),
    }));
    const subtotal = Number(
      lineItems
        .reduce((sum, item) => sum + Number(item.total || 0), 0)
        .toFixed(2),
    );

    let discount = Number(payload.discount ?? 0);
    let discountPercent = Number(
      (payload as { discountPercent?: number }).discountPercent ?? 0,
    );

    if (discountPercent > 0 && discount === 0) {
      discount = Math.min(
        subtotal,
        Number(((subtotal * discountPercent) / 100).toFixed(2)),
      );
    } else if (discount > 0 && discountPercent === 0) {
      discountPercent =
        subtotal > 0 ? Number(((discount / subtotal) * 100).toFixed(2)) : 0;
    }

    discount = Math.min(subtotal, Math.max(0, discount));
    discountPercent =
      subtotal > 0
        ? Math.min(
            100,
            Math.max(0, Number(((discount / subtotal) * 100).toFixed(2))),
          )
        : 0;

    const total = Number(Math.max(0, subtotal - discount).toFixed(2));
    const paidAmount = Math.min(
      total,
      Math.max(0, Number(payload.paidAmount ?? 0)),
    );
    const dueAmount = Number((total - paidAmount).toFixed(2));
    const paymentStatus =
      dueAmount <= 0 ? "Paid" : paidAmount > 0 ? "Partial" : "Due";

    return {
      lineItems,
      subtotal,
      discount,
      discountPercent,
      total,
      paidAmount,
      dueAmount,
      paymentStatus,
    };
  }

  private async nextInvoiceNo(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.model
      .countDocuments({ invoiceNo: new RegExp(`^INV-${year}-`) })
      .exec();
    return `INV-${year}-${String(count + 1).padStart(4, "0")}`;
  }
}
