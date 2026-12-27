import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { Role } from "@vet-demo/shared";

export type RoleDocument = RoleEntity & Document;

@Schema({ timestamps: true })
export class RoleEntity implements Omit<
  Role,
  "id" | "createdAt" | "updatedAt" | "name"
> {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ type: [String], default: [] })
  permissions: string[];

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}
export const RoleSchema = SchemaFactory.createForClass(RoleEntity);
