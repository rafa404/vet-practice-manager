import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { Product } from "@vet-demo/shared";

export type ProductDocument = ProductEntity & Document;

@Schema({ timestamps: true })
export class ProductEntity implements Omit<
  Product,
  "id" | "createdAt" | "updatedAt"
> {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ required: true })
  type: string;

  @Prop()
  category?: string;

  @Prop({ default: 0 })
  fixedPrice: number;

  @Prop({ default: 0 })
  unitPrice: number;

  @Prop({ default: 0 })
  stockQuantity: number;

  @Prop({ default: 10 })
  lowStockThreshold: number;

  @Prop({ default: true })
  active: boolean;

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const ProductSchema = SchemaFactory.createForClass(ProductEntity);
ProductSchema.index({
  name: "text",
  description: "text",
  type: "text",
  category: "text",
});
ProductSchema.index({ active: 1, deletedAt: 1 });
