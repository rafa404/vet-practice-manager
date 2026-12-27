import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { Customer } from "@vet-demo/shared";

export type CustomerDocument = CustomerEntity & Document;

@Schema({ timestamps: true })
export class CustomerEntity implements Omit<
  Customer,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop()
  customerCode: string;

  @Prop({ required: true })
  name: string;

  @Prop()
  type: string;

  @Prop()
  phone: string;

  @Prop()
  email: string;

  @Prop()
  address: string;

  @Prop()
  contact: string;

  @Prop([String])
  identities: string[];

  @Prop({ default: true })
  active: boolean;

  @Prop()
  locationId: string;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const CustomerSchema = SchemaFactory.createForClass(CustomerEntity);
CustomerSchema.index({ customerCode: 1 }, { unique: true, sparse: true });
CustomerSchema.index({
  name: "text",
  email: "text",
  phone: "text",
  customerCode: "text",
});
CustomerSchema.index({ active: 1, deletedAt: 1 });
