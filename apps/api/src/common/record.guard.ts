import {
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from "@nestjs/common";
import type { Request } from "express";
import { type Connection, isObjectIdOrHexString } from "mongoose";

const models: Record<string, string> = {
  patients: "PatientEntity",
  appointments: "AppointmentEntity",
  visits: "VisitEntity",
  "medical-records": "MedicalRecordEntity",
  prescriptions: "PrescriptionEntity",
  invoices: "InvoiceEntity",
};
function id(value: unknown) {
  if (!isObjectIdOrHexString(value))
    throw new BadRequestException("Invalid record reference");
  return String(value);
}
function validateKeys(value: unknown, depth = 0) {
  if (depth > 12) throw new BadRequestException("Nested input is too deep");
  if (value == null || typeof value !== "object") return;
  for (const [k, v] of Object.entries(value)) {
    if (
      k.startsWith("$") ||
      k.includes(".") ||
      [
        "__proto__",
        "prototype",
        "constructor",
        "passwordHash",
        "sessionVersion",
        "deletedAt",
      ].includes(k)
    )
      throw new BadRequestException("Invalid field");
    validateKeys(v, depth + 1);
  }
}

export class RecordGuard implements NestInterceptor {
  constructor(private readonly db: Connection) {}
  async intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.params.id) id(req.params.id);
    validateKeys(req.query);
    for (const param of Object.values(req.query)) {
      if (typeof param !== "string" || param.length > 120)
        throw new BadRequestException("Invalid query");
    }
    if (!["PATCH", "POST", "PUT"].includes(req.method)) return next.handle();
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!body || Array.isArray(body) || typeof body !== "object")
      throw new BadRequestException("Expected a record");
    validateKeys(body);
    const resource = req.path.split("/")[1].toLowerCase();
    const model = models[resource];
    if (!model) return next.handle();
    const previous = req.params.id
      ? await this.db
          .model<{
            customerId?: string;
            patientId?: string;
            startTime?: string;
            endTime?: string;
          }>(model)
          .findOne({ _id: id(req.params.id), deletedAt: null })
          .select("customerId patientId startTime endTime")
          .exec()
      : null;
    if (
      resource === "appointments" &&
      (body.startTime !== undefined || body.endTime !== undefined)
    ) {
      const start = body.startTime ?? previous?.startTime;
      const end = body.endTime ?? previous?.endTime;
      const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
      if (
        typeof start !== "string" ||
        typeof end !== "string" ||
        !time.test(start) ||
        !time.test(end) ||
        start >= end
      )
        throw new BadRequestException(
          "Use HH:MM and choose an end after the start on the same day",
        );
    }
    const customer = body.customerId ?? previous?.customerId;
    const patient = body.patientId ?? previous?.patientId;
    if (
      customer &&
      !(await this.db
        .model("CustomerEntity")
        .exists({ _id: id(customer), deletedAt: null, active: true }))
    )
      throw new BadRequestException("Unknown customer");
    if (
      patient &&
      !(await this.db.model("PatientEntity").exists({
        _id: id(patient),
        ...(customer ? { customerId: id(customer) } : {}),
        deletedAt: null,
        active: true,
      }))
    )
      throw new BadRequestException("Patient and customer do not match");
    if (
      body.clinicianId &&
      !(await this.db.model("User").exists({
        _id: id(body.clinicianId),
        active: true,
        deletedAt: null,
        role: { $in: ["Clinician", "Admin"] },
      }))
    )
      throw new BadRequestException("Unknown clinician");
    return next.handle();
  }
}
