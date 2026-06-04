import { describe, expect, it } from "vitest";
import { formatRomaniaDate, isPredictionOpen, predictionDeadline } from "@/lib/time";

describe("prediction deadline", () => {
  it("is exactly one hour before kickoff", () => {
    const kickoff = new Date("2026-06-15T19:00:00.000Z");
    expect(predictionDeadline(kickoff).toISOString()).toBe("2026-06-15T18:00:00.000Z");
  });

  it("locks at the exact deadline", () => {
    const deadline = new Date("2026-06-15T18:00:00.000Z");
    expect(isPredictionOpen(deadline, new Date("2026-06-15T17:59:59.999Z"))).toBe(true);
    expect(isPredictionOpen(deadline, new Date("2026-06-15T18:00:00.000Z"))).toBe(false);
  });
});

describe("Europe/Bucharest formatting", () => {
  it("changes offset automatically when daylight saving starts", () => {
    expect(formatRomaniaDate(new Date("2026-03-29T00:30:00.000Z"), "HH:mm")).toBe("02:30");
    expect(formatRomaniaDate(new Date("2026-03-29T01:30:00.000Z"), "HH:mm")).toBe("04:30");
  });

  it("changes offset automatically when daylight saving ends", () => {
    expect(formatRomaniaDate(new Date("2026-10-25T00:30:00.000Z"), "HH:mm XXX")).toBe("03:30 +03:00");
    expect(formatRomaniaDate(new Date("2026-10-25T01:30:00.000Z"), "HH:mm XXX")).toBe("03:30 +02:00");
  });
});
