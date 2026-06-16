import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";
import { formatRomaniaDate } from "@/lib/time";

export const metadata = { title: "Rezultate" };

export default async function ResultsPage() {
  const { participant } = await requireParticipant();
  const matches = await db.match.findMany({
    where: { status: { in: ["LIVE", "FINISHED"] } },
    orderBy: { kickoffUtc: "desc" },
    include: { homeTeam: true, awayTeam: true, predictions: { where: { participantId: participant.id } } },
  });
  return (
    <>
      <PageHeader eyebrow="Transparenta punctajului" title="Live si rezultate" description="Scorurile live, rezultatele finale, predictia ta si punctele primite." />
      <div className="space-y-4">
        {matches.length === 0 && <EmptyState title="Nu exista rezultate" description="Scorurile live si rezultatele finale vor aparea automat dupa sincronizare." />}
        {matches.map((match) => {
          const prediction = match.predictions[0];
          const isLive = match.status === "LIVE";
          return <Card key={match.id}><CardContent className="grid gap-4 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-center">
            <div><div className="mb-2 flex flex-wrap gap-2"><Badge tone={isLive ? "danger" : "finished"}>{isLive ? "Live" : "Final"}</Badge>{match.resultSource && <Badge>{match.resultSource}</Badge>}</div><p className="font-black">{match.homeTeam.name} <span className="text-slate-300">-</span> {match.awayTeam.name}</p><p className="mt-1 text-xs text-slate-500">{formatRomaniaDate(match.kickoffUtc)}</p></div>
            <div className="text-center"><p className="text-xs font-bold uppercase text-slate-400">{isLive ? "Scor live" : "Final"}</p><p className="text-xl font-black">{match.homeScore ?? "-"} : {match.awayScore ?? "-"}</p></div>
            <div className="text-center"><p className="text-xs font-bold uppercase text-slate-400">Predictia ta</p><p className="font-black">{prediction ? `${prediction.predictedHomeScore} : ${prediction.predictedAwayScore}` : "-"}</p><Badge tone={isLive ? "locked" : prediction?.pointsAwarded === 3 ? "open" : prediction?.pointsAwarded === 1 ? "finished" : "neutral"}>{isLive ? "In joc" : `${prediction?.pointsAwarded ?? 0} puncte`}</Badge></div>
          </CardContent></Card>;
        })}
      </div>
    </>
  );
}
