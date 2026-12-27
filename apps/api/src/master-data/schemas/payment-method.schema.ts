import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

export type PaymentMethodDocument = PaymentMethodEntity & Document;

@Schema({ timestamps: true })
export class PaymentMethodEntity {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const PaymentMethodSchema =
  SchemaFactory.createForClass(PaymentMethodEntity);
PaymentMethodSchema.index({ name: "text" });
PaymentMethodSchema.index({ active: 1, deletedAt: 1 });
