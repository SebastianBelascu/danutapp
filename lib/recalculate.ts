import { db } from "@/lib/db";
import { calculatePredictionPoints, rankParticipants } from "@/lib/scoring";

export async function recalculateAllRankings() {
  const [finishedMatches, participants, contest] = await Promise.all([
    db.match.findMany({
      where: {
        status: "FINISHED",
        homeScore: { not: null },
        awayScore: { not: null },
      },
      select: { id: true, homeScore: true, awayScore: true },
    }),
    db.participant.findMany({
      where: { status: "ACTIVE" },
      include: { predictions: true },
    }),
    db.contest.findFirst({
      select: { officialChampionTeamId: true },
    }),
  ]);

  const results = new Map(
    finishedMatches.map((match) => [
      match.id,
      { home: match.homeScore!, away: match.awayScore! },
    ]),
  );

  const summaries = participants.map((participant) => {
    let matchPoints = 0;
    let exactScoresCount = 0;
    let correctOutcomesCount = 0;
    const predictionUpdates: Array<{ id: string; points: number }> = [];

    for (const prediction of participant.predictions) {
      const result = results.get(prediction.matchId);
      if (!result) continue;
      const points = calculatePredictionPoints(
        {
          home: prediction.predictedHomeScore,
          away: prediction.predictedAwayScore,
        },
        result,
      );
      matchPoints += points;
      if (points === 3) exactScoresCount++;
      if (points === 1) correctOutcomesCount++;
      predictionUpdates.push({ id: prediction.id, points });
    }

    const championBonusPoints =
      contest?.officialChampionTeamId &&
      participant.championTeamId === contest.officialChampionTeamId
        ? 10
        : 0;

    return {
      id: participant.id,
      totalPoints: matchPoints + championBonusPoints,
      championBonusPoints,
      exactScoresCount,
      correctOutcomesCount,
      predictionUpdates,
    };
  });

  const ranked = rankParticipants(summaries);

  await db.$transaction([
    db.participant.updateMany({
      where: { status: "SUSPENDED" },
      data: { rankingPosition: null },
    }),
    ...ranked.flatMap((participant) => [
      ...participant.predictionUpdates.map((prediction) =>
        db.prediction.update({
          where: { id: prediction.id },
          data: { pointsAwarded: prediction.points, status: "CALCULATED" },
        }),
      ),
      db.participant.update({
        where: { id: participant.id },
        data: {
          totalPoints: participant.totalPoints,
          championBonusPoints: participant.championBonusPoints,
          exactScoresCount: participant.exactScoresCount,
          correctOutcomesCount: participant.correctOutcomesCount,
          rankingPosition: participant.rank,
        },
      }),
    ]),
  ]);
}
