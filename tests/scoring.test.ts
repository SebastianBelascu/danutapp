import { describe, expect, it } from "vitest";
import { calculatePredictionPoints, rankParticipants } from "@/lib/scoring";

describe("calculatePredictionPoints", () => {
  it("awards three points for an exact score", () => {
    expect(calculatePredictionPoints({ home: 2, away: 1 }, { home: 2, away: 1 })).toBe(3);
  });

  it("awards one point for the correct winning outcome", () => {
    expect(calculatePredictionPoints({ home: 3, away: 1 }, { home: 1, away: 0 })).toBe(1);
  });

  it("awards one point for a correct draw without exact score", () => {
    expect(calculatePredictionPoints({ home: 2, away: 2 }, { home: 0, away: 0 })).toBe(1);
  });

  it("awards zero points for an incorrect outcome", () => {
    expect(calculatePredictionPoints({ home: 2, away: 1 }, { home: 0, away: 1 })).toBe(0);
  });
});

describe("rankParticipants", () => {
  it("uses all tie breakers and shares a rank for complete ties", () => {
    const ranked = rankParticipants([
      { id: "a", totalPoints: 10, exactScoresCount: 2, correctOutcomesCount: 4 },
      { id: "b", totalPoints: 12, exactScoresCount: 1, correctOutcomesCount: 4 },
      { id: "c", totalPoints: 10, exactScoresCount: 3, correctOutcomesCount: 2 },
      { id: "d", totalPoints: 10, exactScoresCount: 2, correctOutcomesCount: 4 },
    ]);

    expect(ranked.map(({ id, rank }) => ({ id, rank }))).toEqual([
      { id: "b", rank: 1 },
      { id: "c", rank: 2 },
      { id: "a", rank: 3 },
      { id: "d", rank: 3 },
    ]);
  });
});
