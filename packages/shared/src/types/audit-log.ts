import { z } from 'zod';

export const AuditLogSchema = z.object({
  id: z.string().optional(),
  actorId: z.string().optional(),
  actorName: z.string().optional(),
  action: z.string().min(1),
  entity: z.string().min(1),
  entityId: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.date().optional(),
});

export type AuditLog = z.infer<typeof AuditLogSchema>;
