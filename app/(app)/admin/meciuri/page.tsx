import { saveManualResultAction } from "@/app/actions/admin";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { formatRomaniaDate } from "@/lib/time";

export default async function MatchesAdminPage() {
  const matches = await db.match.findMany({ orderBy: { kickoffUtc: "asc" }, include: { homeTeam: true, awayTeam: true } });
  return (
    <>
      <PageHeader eyebrow="Administrare" title="Meciuri si rezultate" description="Un rezultat manual nu va fi suprascris de sincronizarea ESPN." />
      <div className="space-y-3">{matches.length === 0 && <EmptyState title="Nu exista meciuri" description="Ruleaza sincronizarea ESPN." />}{matches.map((match) => <Card key={match.id}><CardContent className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="flex gap-2"><Badge>{match.status}</Badge>{match.resultSource && <Badge tone={match.resultSource === "MANUAL" ? "locked" : "finished"}>{match.resultSource}</Badge>}</div><p className="mt-2 font-black">{match.homeTeam.name} - {match.awayTeam.name}</p><p className="text-xs text-slate-500">{formatRomaniaDate(match.kickoffUtc)}</p></div><form action={saveManualResultAction} className="flex items-center gap-2"><input type="hidden" name="matchId" value={match.id} /><Input className="size-11 px-1 text-center font-black" type="number" name="homeScore" min="0" max="30" defaultValue={match.homeScore ?? undefined} required /><span>:</span><Input className="size-11 px-1 text-center font-black" type="number" name="awayScore" min="0" max="30" defaultValue={match.awayScore ?? undefined} required /><SubmitButton pendingLabel="...">Salveaza</SubmitButton></form></CardContent></Card>)}</div>
    </>
  );
}
