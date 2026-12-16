import { describe, expect, it } from "vitest";
import { matchIdSchema } from "./match-id";

describe("matchIdSchema", () => {
  it.each(["DEMO_0014", "LA1_1234567890", "a"])("accepts %j", (id) => {
    expect(matchIdSchema.safeParse(id).success).toBe(true);
  });

  it.each(["", "DEMO-0014", "DEMO 0014", "../etc", "%3Cscript%3E", "x".repeat(65)])(
    "rejects %j",
    (id) => {
      expect(matchIdSchema.safeParse(id).success).toBe(false);
    },
  );
});
