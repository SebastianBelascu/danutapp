import { MatchStatus, ResultSource } from "@prisma/client";
import { db } from "@/lib/db";
import { recalculateAllRankings } from "@/lib/recalculate";
import { predictionDeadline } from "@/lib/time";

const ESPN_SCOREBOARD_URL =
  "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=2026&limit=200";
const ESPN_SUMMARY_URL =
  "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/summary";

type EspnTeam = {
  id: string;
  abbreviation?: string;
  displayName: string;
  logo?: string;
};

type EspnCompetitor = {
  homeAway: "home" | "away";
  score: string;
  shootoutScore?: number;
  linescores?: Array<{ displayValue?: string; value?: number }>;
  team: EspnTeam;
};

type EspnCompetition = {
  status: {
    type: {
      name: string;
      state: "pre" | "in" | "post";
      completed: boolean;
    };
  };
  venue?: {
    fullName?: string;
    address?: {
      city?: string;
      country?: string;
    };
  };
  competitors: EspnCompetitor[];
};

export type EspnEvent = {
  id: string;
  date: string;
  season?: {
    slug?: string;
  };
  competitions: EspnCompetition[];
};

type EspnResponse = {
  events?: EspnEvent[];
};

type EspnSummaryResponse = {
  header?: { competitions?: EspnCompetition[] };
};

function scoreAfter90Minutes(competitor: EspnCompetitor) {
  const regulationPeriods = competitor.linescores?.slice(0, 2);
  if (regulationPeriods?.length === 2) {
    const values = regulationPeriods.map((period) =>
      Number(period.value ?? period.displayValue),
    );
    if (values.every(Number.isFinite)) return values[0]! + values[1]!;
  }

  return Number(competitor.score);
}

function parseExternalId(value: string) {
  const id = Number(value);
  if (!Number.isSafeInteger(id)) {
    throw new Error(`ID ESPN invalid: ${value}`);
  }
  return id;
}

export function mapEspnStatus(competition: EspnCompetition): MatchStatus {
  const status = competition.status.type;
  if (status.completed || status.state === "post") return "FINISHED";
  if (status.state === "in") return "LIVE";
  if (status.name.includes("POSTPONED")) return "POSTPONED";
  if (
    status.name.includes("CANCELED") ||
    status.name.includes("CANCELLED") ||
    status.name.includes("ABANDONED")
  ) {
    return "CANCELLED";
  }
  return "SCHEDULED";
}

export function parseEspnEvent(event: EspnEvent) {
  const competition = event.competitions[0];
  if (!competition) throw new Error(`Meciul ESPN ${event.id} nu are competitie.`);

  const home = competition.competitors.find(
    (competitor) => competitor.homeAway === "home",
  );
  const away = competition.competitors.find(
    (competitor) => competitor.homeAway === "away",
  );
  if (!home || !away) {
    throw new Error(`Meciul ESPN ${event.id} nu are ambele echipe.`);
  }

  const status = mapEspnStatus(competition);
  const hasLiveOrFinalScore = status === "LIVE" || status === "FINISHED";
  const kickoffUtc = new Date(event.date);
  if (Number.isNaN(kickoffUtc.getTime())) {
    throw new Error(`Meciul ESPN ${event.id} are o data invalida.`);
  }

  return {
    externalId: parseExternalId(event.id),
    kickoffUtc,
    status,
    stage: event.season?.slug?.replaceAll("-", " ") ?? null,
    venue: competition.venue?.fullName ?? null,
    city: competition.venue?.address?.city ?? null,
    home: {
      externalId: parseExternalId(home.team.id),
      name: home.team.displayName,
      code: home.team.abbreviation || null,
      flagUrl: home.team.logo || null,
      score: hasLiveOrFinalScore ? scoreAfter90Minutes(home) : null,
      penaltyScore: home.shootoutScore ?? null,
    },
    away: {
      externalId: parseExternalId(away.team.id),
      name: away.team.displayName,
      code: away.team.abbreviation || null,
      flagUrl: away.team.logo || null,
      score: hasLiveOrFinalScore ? scoreAfter90Minutes(away) : null,
      penaltyScore: away.shootoutScore ?? null,
    },
  };
}

async function addPeriodScoresForExtraTime(event: EspnEvent) {
  const statusName = event.competitions[0]?.status.type.name ?? "";
  if (!statusName.includes("AET") && !statusName.includes("PEN")) return event;

  const response = await fetch(`${ESPN_SUMMARY_URL}?event=${event.id}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Pronostic2026/1.0",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    throw new Error(`ESPN summary a raspuns cu status ${response.status}.`);
  }

  const payload = (await response.json()) as EspnSummaryResponse;
  const competition = payload.header?.competitions?.[0];
  if (!competition) {
    throw new Error(`Meciul ESPN ${event.id} nu are detalii pe reprize.`);
  }

  return { ...event, competitions: [competition] };
}

async function upsertTeam(team: ReturnType<typeof parseEspnEvent>["home"]) {
  return db.team.upsert({
    where: { externalId: team.externalId },
    create: {
      externalId: team.externalId,
      name: team.name,
      code: team.code,
      flagUrl: team.flagUrl,
    },
    update: {
      name: team.name,
      code: team.code || undefined,
      flagUrl: team.flagUrl || undefined,
    },
  });
}

export async function syncMatches() {
  const log = await db.syncLog.create({ data: { status: "RUNNING" } });
  let matchesCreated = 0;
  let matchesUpdated = 0;
  let resultsChanged = 0;

  try {
    const response = await fetch(ESPN_SCOREBOARD_URL, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Pronostic2026/1.0",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      throw new Error(`ESPN a raspuns cu status ${response.status}.`);
    }

    const payload = (await response.json()) as EspnResponse;
    const events = payload.events ?? [];
    if (events.length < 100) {
      throw new Error(
        `ESPN a returnat doar ${events.length} meciuri; sincronizarea a fost oprita preventiv.`,
      );
    }

    for (const event of events) {
      const item = parseEspnEvent(await addPeriodScoresForExtraTime(event));
      const [homeTeam, awayTeam, existing] = await Promise.all([
        upsertTeam(item.home),
        upsertTeam(item.away),
        db.match.findUnique({ where: { externalId: item.externalId } }),
      ]);
      const resultChanged =
        item.status === "FINISHED" &&
        existing?.resultSource !== ResultSource.MANUAL &&
        (existing?.homeScore !== item.home.score ||
          existing?.awayScore !== item.away.score);

      if (!existing) matchesCreated++;
      else matchesUpdated++;
      if (resultChanged) resultsChanged++;

      const shared = {
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        kickoffUtc: item.kickoffUtc,
        predictionDeadlineUtc: predictionDeadline(item.kickoffUtc),
        venue: item.venue,
        city: item.city,
        sourceTimezone: "UTC",
        stage: item.stage,
        lastSyncAt: new Date(),
        syncError: null,
      };

      await db.match.upsert({
        where: { externalId: item.externalId },
        create: {
          externalId: item.externalId,
          ...shared,
          status: item.status,
          homeScore: item.home.score,
          awayScore: item.away.score,
          homePenaltyScore: item.home.penaltyScore,
          awayPenaltyScore: item.away.penaltyScore,
          resultSource: item.status === "FINISHED" ? "ESPN" : null,
        },
        update:
          existing?.resultSource === ResultSource.MANUAL
            ? shared
            : {
                ...shared,
                status: item.status,
                homeScore: item.home.score,
                awayScore: item.away.score,
                homePenaltyScore: item.home.penaltyScore,
                awayPenaltyScore: item.away.penaltyScore,
                resultSource: item.status === "FINISHED" ? "ESPN" : null,
              },
      });
    }

    if (resultsChanged > 0) await recalculateAllRankings();
    return await db.syncLog.update({
      where: { id: log.id },
      data: {
        status: "SUCCESS",
        finishedAt: new Date(),
        matchesCreated,
        matchesUpdated,
        resultsChanged,
      },
    });
  } catch (error) {
    await db.syncLog.update({
      where: { id: log.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        matchesCreated,
        matchesUpdated,
        resultsChanged,
        error: error instanceof Error ? error.message : "Eroare necunoscuta",
      },
    });
    throw error;
  }
}
