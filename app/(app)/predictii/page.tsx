import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { savePredictionAction } from "@/app/actions/participant";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";
import { formatRomaniaDate, isPredictionOpen } from "@/lib/time";

export const metadata = { title: "Predictii" };

export default async function PredictionsPage() {
  const { participant } = await requireParticipant();
  if (!participant.championLocked) redirect("/campioana");
  const matches = await db.match.findMany({
    orderBy: { kickoffUtc: "asc" },
    include: { homeTeam: true, awayTeam: true, predictions: { where: { participantId: participant.id } } },
  });

  return (
    <>
      <PageHeader eyebrow="Predictiile mele" title="Meciuri" description="Poti modifica scorul pana cu o ora inainte de start." />
      <div className="space-y-4">
        {matches.length === 0 && <EmptyState title="Nu exista meciuri" description="Administratorul trebuie sa sincronizeze programul competitiei." />}
        {matches.map((match) => {
          const prediction = match.predictions[0];
          const open = match.status === "SCHEDULED" && isPredictionOpen(match.predictionDeadlineUtc);
          return (
            <Card key={match.id}>
              <CardContent className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge tone={open ? "open" : match.status === "FINISHED" ? "finished" : "locked"}>{open ? "Deschisa" : match.status === "FINISHED" ? "Final" : "Blocata"}</Badge>
                    {match.stage && <Badge>{match.stage}</Badge>}
                  </div>
                  <p className="text-lg font-black">{match.homeTeam.name} <span className="px-1 text-slate-300">-</span> {match.awayTeam.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Start: {formatRomaniaDate(match.kickoffUtc)} · Deadline: {formatRomaniaDate(match.predictionDeadlineUtc)}</p>
                </div>
                {open ? (
                  <form action={savePredictionAction} className="flex items-center gap-2">
                    <input type="hidden" name="matchId" value={match.id} />
                    <Input className="size-12 px-1 text-center text-lg font-black" type="number" min="0" max="30" name="homeScore" defaultValue={prediction?.predictedHomeScore} required aria-label={`Scor ${match.homeTeam.name}`} />
                    <span className="font-black text-slate-400">:</span>
                    <Input className="size-12 px-1 text-center text-lg font-black" type="number" min="0" max="30" name="awayScore" defaultValue={prediction?.predictedAwayScore} required aria-label={`Scor ${match.awayTeam.name}`} />
                    <SubmitButton pendingLabel="...">{prediction ? "Actualizeaza" : "Salveaza"}</SubmitButton>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 font-black">
                    <LockKeyhole className="size-4 text-slate-500" />
                    {prediction ? `${prediction.predictedHomeScore} : ${prediction.predictedAwayScore}` : "Fara predictie"}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
