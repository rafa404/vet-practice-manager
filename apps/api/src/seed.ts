import { randomBytes } from "node:crypto";
import { hash } from "bcrypt";
import { Connection, Types } from "mongoose";
import { UserRole } from "@vet-demo/shared";

const id = (n: number) => new Types.ObjectId(n.toString(16).padStart(24, "0"));

export async function seedDemo(db: Connection, password: string) {
  if (db.host !== "127.0.0.1" || db.name !== "vet_training")
    throw new Error("Expected the local training database");
  if (password.trim().length < 12 || Buffer.byteLength(password) > 72)
    throw new Error(
      "Choose a demo-only passphrase between 12 characters and 72 bytes",
    );
  async function insert(
    model: string,
    n: number,
    fields: Record<string, unknown>,
  ) {
    const collection = db.model(model);
    const _id = id(n);
    if (!(await collection.exists({ _id })))
      await collection.create({ _id, ...fields, deletedAt: null });
  }
  const accounts = [
    [1, "Local administrator", UserRole.Admin, "admin"],
    [2, "Review desk", UserRole.Viewer, "viewer"],
    [3, "Demo clinician", UserRole.Clinician, "clinician"],
    [4, "Front desk", UserRole.Receptionist, "desk"],
  ] as const;
  for (const [n, name, role, alias] of accounts) {
    const pass = n === 1 ? password : randomBytes(32).toString("hex");
    await insert("User", n, {
      name,
      role,
      email: alias + "@example.invalid",
      active: true,
      passwordHash: await hash(pass, 12),
    });
  }
  await insert("PracticeLocationEntity", 5, {
    name: "Fern Paw Demo",
    timezone: "Asia/Dhaka",
    currencySymbol: "৳",
    active: true,
    prescriptionFooterNote: "Simulation only. Not valid for treatment.",
    invoiceFooterNote: "Sample invoice. No payment due.",
  });
  for (const [index, name, species] of [
    [0, "Pip", "Cat"],
    [1, "Scout", "Dog"],
    [2, "Clover", "Rabbit"],
  ] as const) {
    const customerId = id(10 + index);
    const patientId = id(20 + index);
    await insert("CustomerEntity", 10 + index, {
      name: "Sample household " + (index + 1),
      customerCode: "DEMO-C" + (index + 1),
      active: true,
    });
    await insert("PatientEntity", 20 + index, {
      name,
      patientCode: "DEMO-P" + (index + 1),
      customerId,
      species,
      sex: "Unknown",
      age: "2 years",
      active: true,
    });
    await insert("AppointmentEntity", 30 + index, {
      patientId,
      customerId,
      clinicianId: id(3),
      date: new Date("2030-04-12T00:00:00Z"),
      startTime: 10 + index + ":00",
      endTime: 10 + index + ":30",
      appointmentType: "Sample checkup",
      status: "Confirmed",
    });
  }
  await insert("ProductEntity", 40, {
    name: "Practice food bowl",
    category: "Accessories",
    type: "Product",
    stockQuantity: 8,
    unitPrice: 240,
    active: true,
  });
}
