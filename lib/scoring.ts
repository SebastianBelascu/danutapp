export type Score = {
  home: number;
  away: number;
};

export type RankingInput = {
  id: string;
  totalPoints: number;
  exactScoresCount: number;
  correctOutcomesCount: number;
};

function outcome(score: Score) {
  return Math.sign(score.home - score.away);
}

export function calculatePredictionPoints(
  prediction: Score,
  result: Score,
): 0 | 1 | 3 {
  if (prediction.home === result.home && prediction.away === result.away) {
    return 3;
  }

  return outcome(prediction) === outcome(result) ? 1 : 0;
}

export function rankParticipants<T extends RankingInput>(participants: T[]) {
  const sorted = [...participants].sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.exactScoresCount - a.exactScoresCount ||
      b.correctOutcomesCount - a.correctOutcomesCount,
  );

  let previous: T | undefined;
  let rank = 0;

  return sorted.map((participant, index) => {
    const tied =
      previous &&
      previous.totalPoints === participant.totalPoints &&
      previous.exactScoresCount === participant.exactScoresCount &&
      previous.correctOutcomesCount === participant.correctOutcomesCount;

    if (!tied) {
      rank = index + 1;
    }
    previous = participant;

    return { ...participant, rank };
  });
}
