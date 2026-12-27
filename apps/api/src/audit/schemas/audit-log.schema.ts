import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";
import { AuditLog } from "@vet-demo/shared";

export type AuditLogDocument = AuditLogEntity & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class AuditLogEntity implements Omit<AuditLog, "id" | "createdAt"> {
  @Prop()
  actorId?: string;

  @Prop()
  actorName?: string;

  @Prop({ required: true })
  action: string;

  @Prop({ required: true })
  entity: string;

  @Prop()
  entityId?: string;

  @Prop({ type: Object, default: {} })
  metadata?: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLogEntity);
AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ entity: 1, action: 1 });
