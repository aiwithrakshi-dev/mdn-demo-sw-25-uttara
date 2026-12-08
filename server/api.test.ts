/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { describe, expect, it } from "vitest";
import { extractOrderNumber, isVerifiedOrderLookup } from "./api";

describe("public order lookup verification", () => {
  it("normalizes extracted order numbers to the database format", () => {
    expect(extractOrderNumber("Where is order KK10206?")).toBe("#KK10206");
    expect(extractOrderNumber("Where is order #kk10206?")).toBe("#KK10206");
    expect(extractOrderNumber("Where is my order?")).toBeNull();
  });

  it("requires a matching customer order and its delivery pincode", () => {
    const order = { number: "#KK10206", pincode: "560001" };

    expect(isVerifiedOrderLookup(order, "#KK10206", "560001")).toBe(true);
    expect(isVerifiedOrderLookup(undefined, "#KK10206", "560001")).toBe(
      false
    );
    expect(isVerifiedOrderLookup(order, "#KK99999", "560001")).toBe(false);
    expect(isVerifiedOrderLookup(order, "#KK10206", "560002")).toBe(false);
  });
});
