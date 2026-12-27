import { LoginPayloadSchema, UserPayloadSchema } from "./api-dtos";
import { UserRole } from "@vet-demo/shared";
import { makeListFilter } from "./list-query";

describe("input boundaries", () => {
  const person = {
    name: "Test staff",
    role: UserRole.Viewer,
    email: "staff@example.invalid",
  };
  it("requires a password for every new user", () => {
    expect(UserPayloadSchema.safeParse(person).success).toBe(false);
  });
  it("does not accept an oversized password", () => {
    expect(
      LoginPayloadSchema.safeParse({
        email: person.email,
        password: "x".repeat(73),
      }).success,
    ).toBe(false);
  });
  it("rejects object filters and unbounded search text", () => {
    expect(() => makeListFilter({ status: {} as never }, ["name"])).toThrow();
    expect(() =>
      makeListFilter({ search: "a".repeat(150) }, ["name"]),
    ).toThrow();
  });
});
