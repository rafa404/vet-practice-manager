import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema } from "mongoose";
import { InvoiceLineItem } from "@vet-demo/shared";

export type InvoiceDocument = InvoiceEntity & Document;

@Schema({ _id: false })
export class InvoiceLineItemEntity implements InvoiceLineItem {
  @Prop({ default: "Product" })
  itemType: string;

  @Prop()
  itemId?: string;

  @Prop({ required: true })
  description: string;

  @Prop({ default: 1 })
  quantity: number;

  @Prop({ default: 0 })
  unitPrice: number;

  @Prop({ default: 0 })
  total: number;
}

const InvoiceLineItemSchema = SchemaFactory.createForClass(
  InvoiceLineItemEntity,
);

@Schema({ timestamps: true })
export class InvoiceEntity {
  @Prop({ required: true, unique: true })
  invoiceNo: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "CustomerEntity",
  })
  customerId: string;

  @Prop({
    required: true,
    type: MongooseSchema.Types.ObjectId,
    ref: "PatientEntity",
  })
  patientId: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "AppointmentEntity" })
  appointmentId?: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "PrescriptionEntity" })
  prescriptionId?: string;

  @Prop({ type: [InvoiceLineItemSchema], default: [] })
  lineItems: InvoiceLineItemEntity[];

  @Prop({ default: 0 })
  subtotal: number;

  @Prop({ default: 0 })
  discount: number;

  @Prop({ default: 0 })
  discountPercent: number;

  @Prop({ default: 0 })
  total: number;

  @Prop({ default: 0 })
  paidAmount: number;

  @Prop({ default: 0 })
  dueAmount: number;

  @Prop({ enum: ["Paid", "Due", "Partial"], default: "Due" })
  paymentStatus: "Paid" | "Due" | "Partial";

  @Prop({ default: "Due" })
  paymentMethod: string;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const InvoiceSchema = SchemaFactory.createForClass(InvoiceEntity);
InvoiceSchema.index({
  invoiceNo: "text",
  paymentMethod: "text",
  "lineItems.description": "text",
});
InvoiceSchema.index({ customerId: 1, deletedAt: 1 });
InvoiceSchema.index({ patientId: 1, deletedAt: 1 });
InvoiceSchema.index({ paymentStatus: 1, deletedAt: 1 });
