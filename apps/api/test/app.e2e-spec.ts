import type { Server } from "node:http";
import { z } from "zod";
const authResult = z.object({ access_token: z.string() });
const recordId = z.object({ _id: z.string() });
const patients = z.object({
  data: z.array(recordId.extend({ customerId: recordId })),
});
import { randomBytes } from "node:crypto";
import request from "supertest";
declare const createDemo: typeof import("../src/bootstrap").createDemo;
declare const seedDemo: typeof import("../src/seed").seedDemo;

jest.setTimeout(120_000);
describe("isolated practice API", () => {
  const password = randomBytes(24).toString("hex");
  const user = { email: "admin@example.invalid", password };
  let demo: Awaited<ReturnType<typeof createDemo>>;
  let admin: string;
  const api = () => request(demo.app.getHttpServer() as Server);
  beforeAll(async () => {
    demo = await createDemo(password);
    const response = await api().post("/auth/login").send(user).expect(200);
    admin = "Bearer " + authResult.parse(response.body).access_token;
  });
  afterAll(async () => {
    if (demo) await demo.close();
  });
  it("serves the API name and minimal readiness details", async () => {
    await api().get("/").expect(200, "Fern Paw DBMS API");
    await api()
      .get("/health")
      .expect(200, { status: "ok", database: { state: "connected" } })
      .expect("X-Content-Type-Options", "nosniff")
      .expect("Cache-Control", "no-store");
  });
  it("allows only the local client origin", async () => {
    const origin = "http://127.0.0.1:5173";
    await api()
      .get("/health")
      .set("Origin", origin)
      .expect("Access-Control-Allow-Origin", origin)
      .expect(200);
    await api()
      .get("/health")
      .set("Origin", "https://example.invalid")
      .expect(403);
  });
  it("requires valid authentication", async () => {
    await api().get("/patients").expect(401);
    await api()
      .get("/patients")
      .set("Authorization", "Bearer invalid")
      .expect(401);
    await api()
      .post("/auth/login")
      .send({ ...user, password: password + "x" })
      .expect(401);
    await api().get("/auth/me").set("Authorization", admin).expect(200);
  });
  it("does not duplicate the sample records or disclose hashes on population", async () => {
    await seedDemo(demo.db, password);
    expect(await demo.db.model("PatientEntity").countDocuments()).toBe(3);
    expect(
      await demo.db.model<{ passwordHash: string }>("User").countDocuments(),
    ).toBe(4);
    const list = await api()
      .get("/appointments")
      .set("Authorization", admin)
      .expect(200);
    expect(
      z.object({ data: z.array(z.unknown()) }).parse(list.body).data,
    ).toHaveLength(3);
    expect(JSON.stringify(list.body).includes("passwordHash")).toBe(false);
  });
  it("rejects malformed input, unsafe references and oversized requests", async () => {
    await api()
      .post("/customers")
      .set("Authorization", admin)
      .send({ name: " " })
      .expect(400);
    await api()
      .post("/customers")
      .set("Authorization", admin)
      .send({ name: "Sample", deletedAt: "2030-01-01" })
      .expect(400);
    await api()
      .post("/users")
      .set("Authorization", admin)
      .send({ name: "Staff", role: "Viewer", email: "missing@example.invalid" })
      .expect(400);
    await api()
      .get("/patients/invalid")
      .set("Authorization", admin)
      .expect(400);
    await api()
      .post("/customers")
      .set("Authorization", admin)
      .send({ name: "x".repeat(66000) })
      .expect(413);
    const list = await api()
      .get("/patients")
      .set("Authorization", admin)
      .expect(200);
    await api()
      .post("/appointments")
      .set("Authorization", admin)
      .send({
        patientId: patients.parse(list.body).data[0]._id,
        customerId: patients.parse(list.body).data[1].customerId._id,
        date: "2030-01-01",
        startTime: "10:00",
        endTime: "11:00",
        appointmentType: "Example",
        status: "Pending",
      })
      .expect(400)
      .expect((res) => {
        expect(z.object({ message: z.string() }).parse(res.body).message).toBe(
          "Patient and customer do not match",
        );
      });
  });
  it("allows a local administrator to create, retrieve, update and retire a sample customer", async () => {
    const auth = { Authorization: admin };
    const result = await api()
      .post("/customers")
      .set(auth)
      .send({ name: "Temporary household" })
      .expect(201);
    const path = "/customers/" + recordId.parse(result.body)._id;
    await api().get(path).set(auth).expect(200);
    const changed = await api()
      .patch(path)
      .set(auth)
      .send({ name: "Edited household" })
      .expect(200);
    expect(z.object({ name: z.string() }).parse(changed.body).name).toEqual(
      "Edited household",
    );
    await api().delete(path).set(auth).expect(200);
    await api().get(path).set(auth).expect(404);
  });
  it("enforces read-only access and rejects an existing token after deactivation", async () => {
    const account = {
      email: "readonly@example.invalid",
      password: randomBytes(24).toString("hex"),
    };
    const created = await api()
      .post("/users")
      .set("Authorization", admin)
      .send({ ...account, role: "Viewer", name: "Test reader" })
      .expect(201);
    expect(Object.keys(created.body as object)).not.toContain("passwordHash");
    const stored = await demo.db
      .model<{ passwordHash: string }>("User")
      .findById(recordId.parse(created.body)._id)
      .select("+passwordHash");
    expect(
      Boolean(stored?.passwordHash && stored.passwordHash !== account.password),
    ).toBe(true);
    const session = await api().post("/auth/login").send(account).expect(200);
    const auth = {
      Authorization: "Bearer " + authResult.parse(session.body).access_token,
    };
    await api().get("/patients").set(auth).expect(200);
    await api()
      .post("/customers")
      .set(auth)
      .send({ name: "Blocked" })
      .expect(403);
    await api().post("/auth/register").set(auth).send({}).expect(403);
    await api().get("/audit").set(auth).expect(403);
    await api()
      .patch("/users/" + recordId.parse(created.body)._id)
      .set("Authorization", admin)
      .send({ active: false })
      .expect(200);
    await api().get("/patients").set(auth).expect(401);
  });

  it("recalculates charges with a percentage and a fixed discount on partial edits", async () => {
    const auth = { Authorization: admin };
    const {
      data: [pet],
    } = patients.parse((await api().get("/patients").set(auth)).body);
    const result = await api()
      .post("/invoices")
      .set(auth)
      .send({
        customerId: pet.customerId._id,
        patientId: pet._id,
        lineItems: [
          {
            description: "Training line",
            quantity: 2,
            unitPrice: 125,
            total: 12,
          },
        ],
        discountPercent: 20,
        paidAmount: 50,
      })
      .expect(201);
    expect(result.body).toMatchObject({
      subtotal: 250,
      discount: 50,
      total: 200,
      dueAmount: 150,
    });
    const path = "/invoices/" + recordId.parse(result.body)._id;
    const changed = await api()
      .patch(path)
      .set(auth)
      .send({ discount: 25 })
      .expect(200);
    expect(changed.body).toMatchObject({
      subtotal: 250,
      discount: 25,
      discountPercent: 10,
      paidAmount: 50,
      total: 225,
      dueAmount: 175,
    });
    const paid = await api()
      .patch(path)
      .set(auth)
      .send({ paidAmount: 225 })
      .expect(200);
    expect(paid.body).toMatchObject({
      discount: 25,
      paymentStatus: "Paid",
      dueAmount: 0,
    });
  });
  it("keeps disabled accounts disabled after a name-only edit", async () => {
    const auth = { Authorization: admin };
    const created = await api()
      .post("/users")
      .set(auth)
      .send({
        name: "Disabled staff",
        role: "Viewer",
        active: false,
        email: "disabled@example.invalid",
        password: randomBytes(24).toString("hex"),
      })
      .expect(201);
    const changed = await api()
      .patch("/users/" + recordId.parse(created.body)._id)
      .set(auth)
      .send({ name: "Still disabled" })
      .expect(200);
    expect(changed.body).toMatchObject({ active: false });
  });
  it("creates, edits, issues and opens the print data for a fictional record", async () => {
    const auth = { Authorization: admin };
    const {
      data: [pet],
    } = patients.parse((await api().get("/patients").set(auth)).body);
    const clinician = recordId.parse(
      (await api().get("/auth/me").set(auth)).body,
    );
    const result = await api()
      .post("/prescriptions")
      .set(auth)
      .send({
        customerId: pet.customerId._id,
        patientId: pet._id,
        clinicianId: clinician._id,
        status: "Draft",
        items: [
          {
            medicineName: "Sample item",
            dosage: "Example",
            frequency: "Example",
            duration: "Example",
            quantity: 1,
          },
        ],
      })
      .expect(201);
    const path = "/prescriptions/" + recordId.parse(result.body)._id;
    await api()
      .patch(path)
      .set(auth)
      .send({ diagnosis: "Simulation" })
      .expect(200);
    await api().patch(path).set(auth).send({ status: "Issued" }).expect(200);
    const print = await api()
      .get(path + "/print")
      .set(auth)
      .expect(200);
    expect(print.body).toMatchObject({
      prescription: { status: "Issued", diagnosis: "Simulation" },
    });
    expect(JSON.stringify(print.body).includes("passwordHash")).toBe(false);
  });
  it("invalidates tokens on logout, password change and account reactivation", async () => {
    const account = {
      email: "session@example.invalid",
      password: randomBytes(24).toString("hex"),
    };
    const created = await api()
      .post("/users")
      .set("Authorization", admin)
      .send({ ...account, name: "Local user", role: "Viewer" })
      .expect(201);
    const path = "/users/" + recordId.parse(created.body)._id;
    async function login() {
      const response = await api()
        .post("/auth/login")
        .send(account)
        .expect(200);
      return "Bearer " + authResult.parse(response.body).access_token;
    }
    const first = await login();
    await api().post("/auth/logout").set("Authorization", first).expect(200);
    await api().get("/auth/me").set("Authorization", first).expect(401);
    const second = await login();
    account.password = randomBytes(24).toString("hex");
    await api()
      .patch(path)
      .set("Authorization", admin)
      .send({ password: account.password })
      .expect(200);
    await api().get("/patients").set("Authorization", second).expect(401);
    const third = await login();
    for (const active of [false, true]) {
      await api()
        .patch(path)
        .set("Authorization", admin)
        .send({ active })
        .expect(200);
    }
    await api().get("/patients").set("Authorization", third).expect(401);
    const fresh = await login();
    await api().get("/patients").set("Authorization", fresh).expect(200);
  });

  it("checks appointment times on both full and partial edits", async () => {
    const list = await api()
      .get("/appointments")
      .set("Authorization", admin)
      .expect(200);
    const item = z
      .object({
        data: z.array(
          recordId.extend({ startTime: z.string(), endTime: z.string() }),
        ),
      })
      .parse(list.body).data[0];
    const path = "/appointments/" + item._id;
    for (const changes of [
      { startTime: "28:10" },
      { startTime: item.endTime },
      { endTime: "00:01" },
      { startTime: "13:30", endTime: "12:00" },
    ]) {
      await api()
        .patch(path)
        .set("Authorization", admin)
        .send(changes)
        .expect(400);
    }
    await api()
      .patch(path)
      .set("Authorization", admin)
      .send({ startTime: "15:00", endTime: "15:30" })
      .expect(200);
  });
});
