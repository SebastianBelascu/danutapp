"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";
import { championSchema, predictionSchema } from "@/lib/validators";
import { isPredictionOpen } from "@/lib/time";

export async function selectChampionAction(formData: FormData) {
  const { participant } = await requireParticipant();
  if (participant.championLocked) redirect("/dashboard");

  const parsed = championSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);

  const [team, contest] = await Promise.all([
    db.team.findUnique({ where: { id: parsed.data.teamId } }),
    db.contest.findFirst({ select: { startDate: true } }),
  ]);

  if (!team) throw new Error("Echipa selectata nu exista.");
  if (contest && new Date() >= contest.startDate) {
    throw new Error("Selectarea campioanei s-a inchis.");
  }

  await db.participant.update({
    where: { id: participant.id },
    data: {
      championTeamId: team.id,
      championLocked: true,
      championSelectedAt: new Date(),
    },
  });

  redirect("/dashboard");
}

export async function savePredictionAction(formData: FormData) {
  const { participant } = await requireParticipant();
  if (!participant.championLocked) redirect("/campioana");

  const parsed = predictionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Scorul introdus nu este valid.");

  const match = await db.match.findUnique({
    where: { id: parsed.data.matchId },
    select: { predictionDeadlineUtc: true, status: true },
  });

  if (
    !match ||
    match.status !== "SCHEDULED" ||
    !isPredictionOpen(match.predictionDeadlineUtc)
  ) {
    throw new Error("Predictia este blocata.");
  }

  await db.prediction.upsert({
    where: {
      participantId_matchId: {
        participantId: participant.id,
        matchId: parsed.data.matchId,
      },
    },
    create: {
      participantId: participant.id,
      matchId: parsed.data.matchId,
      predictedHomeScore: parsed.data.homeScore,
      predictedAwayScore: parsed.data.awayScore,
      status: "OPEN",
    },
    update: {
      predictedHomeScore: parsed.data.homeScore,
      predictedAwayScore: parsed.data.awayScore,
      status: "OPEN",
      pointsAwarded: null,
    },
  });

  revalidatePath("/predictii");
  revalidatePath("/dashboard");
}
