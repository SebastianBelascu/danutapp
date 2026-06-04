"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";
import { APIError } from "better-auth/api";
import { provisioningAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { recalculateAllRankings } from "@/lib/recalculate";
import { requireAdmin } from "@/lib/session";
import { syncMatches } from "@/lib/sync";
import { ROMANIA_TIMEZONE } from "@/lib/time";
import {
  contestSettingsSchema,
  manualResultSchema,
  signupSchema,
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

export async function runSyncAction() {
  await requireAdmin();
  await syncMatches();
  revalidatePath("/", "layout");
}

export async function recalculateRankingsAction() {
  await requireAdmin();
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
