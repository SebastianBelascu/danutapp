import { describe, expect, it } from "vitest";
import { mapEspnStatus, parseEspnEvent, type EspnEvent } from "@/lib/sync";

function event(overrides: Partial<EspnEvent> = {}): EspnEvent {
  return {
    id: "760415",
    date: "2026-06-11T19:00Z",
    season: { slug: "group-stage" },
    competitions: [
      {
        status: {
          type: {
            name: "STATUS_SCHEDULED",
            state: "pre",
            completed: false,
          },
        },
        venue: {
          fullName: "Estadio Banorte",
          address: { city: "Mexico City", country: "Mexico" },
        },
        competitors: [
          {
            homeAway: "home",
            score: "0",
            team: {
              id: "203",
              abbreviation: "MEX",
              displayName: "Mexico",
              logo: "https://example.com/mex.png",
            },
          },
          {
            homeAway: "away",
            score: "0",
            team: {
              id: "467",
              abbreviation: "RSA",
              displayName: "South Africa",
            },
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe("ESPN synchronization parser", () => {
  it("parses a scheduled match with UTC kickoff and venue", () => {
    const parsed = parseEspnEvent(event());
    expect(parsed).toMatchObject({
      externalId: 760415,
      status: "SCHEDULED",
      stage: "group stage",
      venue: "Estadio Banorte",
      city: "Mexico City",
      home: { name: "Mexico", code: "MEX", score: null },
      away: { name: "South Africa", code: "RSA", score: null },
    });
    expect(parsed.kickoffUtc.toISOString()).toBe("2026-06-11T19:00:00.000Z");
  });

  it("uses the score after 90 minutes and keeps shootout scores separate", () => {
    const final = event({
      id: "633850",
      date: "2022-12-18T15:00Z",
      competitions: [
        {
          status: {
            type: {
              name: "STATUS_FINAL_PEN",
              state: "post",
              completed: true,
            },
          },
          competitors: [
            {
              homeAway: "home",
              score: "3",
              shootoutScore: 4,
              linescores: [
                { displayValue: "2" },
                { displayValue: "0" },
                { displayValue: "0" },
                { displayValue: "1" },
                { displayValue: "4" },
              ],
              team: { id: "202", displayName: "Argentina" },
            },
            {
              homeAway: "away",
              score: "3",
              shootoutScore: 2,
              linescores: [
                { displayValue: "0" },
                { displayValue: "2" },
                { displayValue: "0" },
                { displayValue: "1" },
                { displayValue: "2" },
              ],
              team: { id: "478", displayName: "France" },
            },
          ],
        },
      ],
    });

    const parsed = parseEspnEvent(final);
    expect(parsed.status).toBe("FINISHED");
    expect(parsed.home).toMatchObject({ score: 2, penaltyScore: 4 });
    expect(parsed.away).toMatchObject({ score: 2, penaltyScore: 2 });
  });

  it("maps live and postponed statuses", () => {
    const competition = event().competitions[0]!;
    expect(
      mapEspnStatus({
        ...competition,
        status: {
          type: { name: "STATUS_IN_PROGRESS", state: "in", completed: false },
        },
      }),
    ).toBe("LIVE");
    expect(
      mapEspnStatus({
        ...competition,
        status: {
          type: { name: "STATUS_POSTPONED", state: "pre", completed: false },
        },
      }),
    ).toBe("POSTPONED");
  });
});
