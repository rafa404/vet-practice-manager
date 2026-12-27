import { makeListFilter } from "./list-query";

describe("list query helpers", () => {
  it("builds search and active filters for customer API lists", () => {
    const filter = makeListFilter({ search: "Bella", status: "active" }, [
      "name",
      "email",
    ]);

    expect(filter).toMatchObject({ active: true, deletedAt: null });
    expect(filter.$or).toHaveLength(2);
  });

  it("maps workflow statuses to a status field", () => {
    const filter = makeListFilter({ status: "Confirmed" }, ["appointmentType"]);

    expect(filter).toMatchObject({ status: "Confirmed", deletedAt: null });
  });
});
