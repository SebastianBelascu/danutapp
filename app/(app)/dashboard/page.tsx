import Link from "next/link";
import { ArrowRight, CheckCircle2, Crosshair, Star, Trophy } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";
import { formatRomaniaDate, isPredictionOpen } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user, participant } = await requireParticipant();
  const [liveMatches, upcoming, leaders, champion] = await Promise.all([
    db.match.findMany({
      where: { status: "LIVE" },
      orderBy: { kickoffUtc: "asc" },
      include: { homeTeam: true, awayTeam: true, predictions: { where: { participantId: participant.id } } },
    }),
    db.match.findMany({
      where: { kickoffUtc: { gt: new Date() }, status: "SCHEDULED" },
      orderBy: { kickoffUtc: "asc" },
      take: 4,
      include: { homeTeam: true, awayTeam: true, predictions: { where: { participantId: participant.id } } },
    }),
    db.participant.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ totalPoints: "desc" }, { exactScoresCount: "desc" }, { correctOutcomesCount: "desc" }],
      take: 3,
      include: { user: true },
    }),
    participant.championTeamId ? db.team.findUnique({ where: { id: participant.championTeamId } }) : null,
  ]);

  return (
    <>
      <PageHeader eyebrow="Cupa Mondiala 2026" title={`Salut, ${user.name.split(" ")[0]}`} description="Predictiile si clasamentul tau, intr-un singur loc." />
      {!participant.championLocked && (
        <Card className="mb-6 border-amber-200 bg-amber-50">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-bold text-amber-950">Alege campioana inainte sa continui</p><p className="text-sm text-amber-800">Alegerea corecta aduce 10 puncte.</p></div>
            <Link href="/campioana" className={buttonClassName()}>Alege acum</Link>
          </CardContent>
        </Card>
      )}
      {liveMatches.length > 0 && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Meciuri live</CardTitle>
            <Link href="/rezultate" className="text-sm font-bold text-red-700">Scoruri <ArrowRight className="inline size-4" /></Link>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {liveMatches.map((match) => {
              const prediction = match.predictions[0];
              return <div key={match.id} className="rounded-xl border border-red-200 bg-white p-4"><div className="mb-2 flex items-center justify-between gap-3"><Badge tone="danger">Live</Badge><span className="text-xl font-black">{match.homeScore ?? "-"} : {match.awayScore ?? "-"}</span></div><p className="font-bold">{match.homeTeam.name} <span className="text-slate-400">vs</span> {match.awayTeam.name}</p><p className="mt-1 text-xs text-slate-500">Predictia ta: {prediction ? `${prediction.predictedHomeScore} : ${prediction.predictedAwayScore}` : "-"}</p></div>;
            })}
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [Trophy, "Puncte totale", participant.totalPoints],
          [Crosshair, "Scoruri exacte", participant.exactScoresCount],
          [CheckCircle2, "Rezultate corecte", participant.correctOutcomesCount],
          [Star, "Campioana aleasa", champion?.name ?? "Nealeasa"],
        ].map(([Icon, label, value]) => {
          const StatIcon = Icon as typeof Trophy;
          return <Card key={label as string}><CardContent className="p-5"><StatIcon className="size-5 text-emerald-600" /><p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">{label as string}</p><p className="mt-1 text-2xl font-black">{value as string | number}</p></CardContent></Card>;
        })}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>Urmatoarele meciuri</CardTitle><Link href="/predictii" className="text-sm font-bold text-emerald-700">Toate <ArrowRight className="inline size-4" /></Link></CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? <EmptyState title="Niciun meci programat" description="Meciurile vor aparea dupa sincronizare." /> : upcoming.map((match) => {
              const prediction = match.predictions[0];
              const open = isPredictionOpen(match.predictionDeadlineUtc);
              return <div key={match.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1"><p className="font-bold">{match.homeTeam.name} <span className="text-slate-400">vs</span> {match.awayTeam.name}</p><p className="mt-1 text-xs text-slate-500">{formatRomaniaDate(match.kickoffUtc)}</p></div>
                <Badge tone={open ? "open" : "locked"}>{prediction ? `${prediction.predictedHomeScore} - ${prediction.predictedAwayScore}` : open ? "De completat" : "Blocata"}</Badge>
              </div>;
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top 3</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {leaders.map((leader, index) => <div key={leader.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><span className="grid size-8 place-items-center rounded-full bg-slate-950 text-sm font-black text-white">{leader.rankingPosition ?? index + 1}</span><p className="min-w-0 flex-1 truncate font-semibold">{leader.user.name}</p><strong>{leader.totalPoints}p</strong></div>)}
            {leaders.length === 0 && <p className="text-sm text-slate-500">Nu exista participanti.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
