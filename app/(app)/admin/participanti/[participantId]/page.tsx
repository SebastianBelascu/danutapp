import Link from "next/link";
import { notFound } from "next/navigation";
import {
  resetParticipantPasswordAction,
  updateParticipantChampionAction,
  updateParticipantPredictionAction,
} from "@/app/actions/admin";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/lib/db";
import { formatRomaniaDate } from "@/lib/time";

export const metadata = { title: "Editare participant" };

export default async function ParticipantAdminPage({
  params,
}: {
  params: Promise<{ participantId: string }>;
}) {
  const { participantId } = await params;
  const [participant, teams, matches] = await Promise.all([
    db.participant.findUnique({
      where: { id: participantId },
      include: { user: true, championTeam: true },
    }),
    db.team.findMany({ orderBy: { name: "asc" } }),
    db.match.findMany({
      orderBy: { kickoffUtc: "asc" },
      include: {
        homeTeam: true,
        awayTeam: true,
        predictions: { where: { participantId } },
      },
    }),
  ]);

  if (!participant) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Administrare participant"
        title={participant.user.name}
        description={participant.user.email}
      />

      <div className="mb-5">
        <Link
          href="/admin/participanti"
          className={buttonClassName({ variant: "outline", size: "sm" })}
        >
          Inapoi la participanti
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <Card>
          <CardHeader>
            <CardTitle>Campioana aleasa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={participant.championLocked ? "locked" : "open"}>
                {participant.championLocked ? "Blocata" : "Neblocata"}
              </Badge>
              <span className="text-sm font-semibold text-slate-700">
                {participant.championTeam?.name ?? "Fara alegere"}
              </span>
            </div>
            <form action={updateParticipantChampionAction} className="space-y-3">
              <input type="hidden" name="participantId" value={participant.id} />
              <select
                name="teamId"
                defaultValue={participant.championTeamId ?? ""}
                required
              >
                <option value="" disabled>
                  Selecteaza echipa
                </option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
              <SubmitButton>Salveaza campioana</SubmitButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rezumat</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase text-slate-500">Puncte</p>
                <p className="text-2xl font-black">{participant.totalPoints}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase text-slate-500">Status</p>
                <p className="text-lg font-black">{participant.status}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Scoruri exacte
                </p>
                <p className="text-2xl font-black">{participant.exactScoresCount}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Rezultate corecte
                </p>
                <p className="text-2xl font-black">
                  {participant.correctOutcomesCount}
                </p>
              </div>
            </div>
            <form action={resetParticipantPasswordAction} className="space-y-3">
              <input type="hidden" name="participantId" value={participant.id} />
              <label className="space-y-1">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Parola temporara
                </span>
                <Input name="password" type="password" required minLength={8} />
              </label>
              <SubmitButton variant="outline" pendingLabel="Se salveaza...">
                Reseteaza parola
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Pronosticuri</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Meci</Th>
                <Th>Start</Th>
                <Th>Status</Th>
                <Th>Pronostic</Th>
              </tr>
            </thead>
            <tbody>
              {matches.map((match) => {
                const prediction = match.predictions[0];
                return (
                  <tr key={match.id}>
                    <Td className="font-semibold">
                      {match.homeTeam.name} - {match.awayTeam.name}
                    </Td>
                    <Td>{formatRomaniaDate(match.kickoffUtc)}</Td>
                    <Td>
                      <Badge
                        tone={
                          match.status === "FINISHED"
                            ? "finished"
                            : match.status === "SCHEDULED"
                              ? "open"
                              : "locked"
                        }
                      >
                        {match.status}
                      </Badge>
                    </Td>
                    <Td>
                      <form
                        action={updateParticipantPredictionAction}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="hidden"
                          name="participantId"
                          value={participant.id}
                        />
                        <input type="hidden" name="matchId" value={match.id} />
                        <Input
                          className="size-11 px-1 text-center font-black"
                          type="number"
                          name="homeScore"
                          min="0"
                          max="30"
                          defaultValue={prediction?.predictedHomeScore}
                          required
                          aria-label={`Scor ${match.homeTeam.name}`}
                        />
                        <span className="font-black text-slate-400">:</span>
                        <Input
                          className="size-11 px-1 text-center font-black"
                          type="number"
                          name="awayScore"
                          min="0"
                          max="30"
                          defaultValue={prediction?.predictedAwayScore}
                          required
                          aria-label={`Scor ${match.awayTeam.name}`}
                        />
                        <SubmitButton
                          pendingLabel="..."
                          variant="outline"
                          className="h-9"
                        >
                          Salveaza
                        </SubmitButton>
                      </form>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
