"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";
import { APIError } from "better-auth/api";
import { hashPassword } from "better-auth/crypto";
import { provisioningAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { recalculateAllRankings } from "@/lib/recalculate";
import { requireAdmin } from "@/lib/session";
import { syncMatches } from "@/lib/sync";
import { ROMANIA_TIMEZONE } from "@/lib/time";
import {
  contestSettingsSchema,
  championSchema,
  predictionSchema,
  manualResultSchema,
  signupSchema,
  passwordResetSchema,
} from "@/lib/validators";

export async function updateContestAction(formData: FormData) {
  await requireAdmin();
  const parsed = contestSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Configuratia concursului nu este valida.");

  const contest = await db.contest.findFirst({ select: { id: true } });
  if (!contest) throw new Error("Concursul nu a fost initializat.");

  await db.contest.update({
    where: { id: contest.id },
    data: {
      name: parsed.data.name,
      rules: parsed.data.rules,
      startDate: fromZonedTime(parsed.data.startDate, ROMANIA_TIMEZONE),
      endDate: fromZonedTime(parsed.data.endDate, ROMANIA_TIMEZONE),
      registrationDeadline: fromZonedTime(
        parsed.data.registrationDeadline,
        ROMANIA_TIMEZONE,
      ),
    },
  });
  revalidatePath("/admin");
}

export async function saveManualResultAction(formData: FormData) {
  await requireAdmin();
  const parsed = manualResultSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Rezultatul nu este valid.");

  await db.match.update({
    where: { id: parsed.data.matchId },
    data: {
      homeScore: parsed.data.homeScore,
      awayScore: parsed.data.awayScore,
      status: "FINISHED",
      resultSource: "MANUAL",
      syncError: null,
    },
  });
  await recalculateAllRankings();
  revalidatePath("/", "layout");
}

export async function validateChampionAction(formData: FormData) {
  await requireAdmin();
  const teamId = String(formData.get("teamId") ?? "");
  const team = await db.team.findUnique({ where: { id: teamId } });
  const contest = await db.contest.findFirst({ select: { id: true } });
  if (!team || !contest) throw new Error("Date invalide.");

  await db.contest.update({
    where: { id: contest.id },
    data: {
      officialChampionTeamId: team.id,
      championValidatedAt: new Date(),
    },
  });
  await recalculateAllRankings();
  revalidatePath("/", "layout");
}

export async function toggleParticipantAction(formData: FormData) {
  await requireAdmin();
  const participantId = String(formData.get("participantId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "ACTIVE" && status !== "SUSPENDED") {
    throw new Error("Status invalid.");
  }

  await db.participant.update({
    where: { id: participantId },
    data: { status },
  });
  await recalculateAllRankings();
  revalidatePath("/admin/participanti");
  revalidatePath("/clasament");
}

export async function updateParticipantChampionAction(formData: FormData) {
  await requireAdmin();
  const participantId = String(formData.get("participantId") ?? "");
  const parsed = championSchema.safeParse(Object.fromEntries(formData));
  if (!participantId || !parsed.success) throw new Error("Date invalide.");

  const [participant, team] = await Promise.all([
    db.participant.findUnique({ where: { id: participantId } }),
    db.team.findUnique({ where: { id: parsed.data.teamId } }),
  ]);
  if (!participant || !team) throw new Error("Participantul sau echipa nu exista.");

  await db.participant.update({
    where: { id: participant.id },
    data: {
      championTeamId: team.id,
      championLocked: true,
      championSelectedAt: new Date(),
    },
  });
  await recalculateAllRankings();
  revalidatePath(`/admin/participanti/${participant.id}`);
  revalidatePath("/admin/participanti");
  revalidatePath("/clasament");
  revalidatePath("/dashboard");
}

export async function updateParticipantPredictionAction(formData: FormData) {
  await requireAdmin();
  const participantId = String(formData.get("participantId") ?? "");
  const parsed = predictionSchema.safeParse(Object.fromEntries(formData));
  if (!participantId || !parsed.success) throw new Error("Scorul introdus nu este valid.");

  const [participant, match] = await Promise.all([
    db.participant.findUnique({ where: { id: participantId } }),
    db.match.findUnique({ where: { id: parsed.data.matchId } }),
  ]);
  if (!participant || !match) throw new Error("Participantul sau meciul nu exista.");

  await db.prediction.upsert({
    where: {
      participantId_matchId: {
        participantId: participant.id,
        matchId: match.id,
      },
    },
    create: {
      participantId: participant.id,
      matchId: match.id,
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
  await recalculateAllRankings();
  revalidatePath(`/admin/participanti/${participant.id}`);
  revalidatePath("/admin/participanti");
  revalidatePath("/clasament");
  revalidatePath("/dashboard");
}

export async function resetParticipantPasswordAction(formData: FormData) {
  await requireAdmin();
  const participantId = String(formData.get("participantId") ?? "");
  const parsed = passwordResetSchema.safeParse(Object.fromEntries(formData));
  if (!participantId || !parsed.success) {
    throw new Error(parsed.error?.issues[0]?.message ?? "Parola nu este valida.");
  }

  const participant = await db.participant.findUnique({
    where: { id: participantId },
    select: { id: true, userId: true },
  });
  if (!participant) throw new Error("Participantul nu exista.");

  const password = await hashPassword(parsed.data.password);
  await db.$transaction([
    db.account.upsert({
      where: {
        providerId_accountId: {
          providerId: "credential",
          accountId: participant.userId,
        },
      },
      create: {
        providerId: "credential",
        accountId: participant.userId,
        userId: participant.userId,
        password,
      },
      update: { password },
    }),
    db.session.deleteMany({ where: { userId: participant.userId } }),
  ]);

  revalidatePath(`/admin/participanti/${participant.id}`);
}

export async function runSyncAction() {
  await requireAdmin();
  await syncMatches();
  revalidatePath("/", "layout");
}

export async function recalculateRankingsAction() {
  await requireAdmin();
  // Refresh official scores first so old extra-time totals are corrected too.
  await syncMatches();
  await recalculateAllRankings();
  revalidatePath("/", "layout");
}

export async function addParticipantAction(formData: FormData) {
  await requireAdmin();
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);

  try {
    const created = await provisioningAuth.api.signUpEmail({
      body: parsed.data,
    });
    await db.participant.upsert({
      where: { userId: created.user.id },
      create: { userId: created.user.id },
      update: {},
    });
  } catch (error) {
    throw new Error(
      error instanceof APIError
        ? "Contul exista deja sau datele nu sunt valide."
        : "Participantul nu a putut fi creat.",
    );
  }

  revalidatePath("/admin/participanti");
}
