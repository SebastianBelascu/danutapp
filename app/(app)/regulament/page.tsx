import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Regulament" };

export default async function RulesPage() {
  await requireUser();
  const contest = await db.contest.findFirst();
  return (
    <>
      <PageHeader eyebrow="Regulament" title={contest?.name ?? "Cupa Mondiala 2026"} description="Reguli simple, punctaj transparent." />
      <div className="grid gap-4 md:grid-cols-3">
        {[["3 puncte", "Scor exact", "Predictia este identica rezultatului oficial."], ["1 punct", "Rezultat corect", "Ai anticipat corect victoria sau egalul."], ["10 puncte", "Campioana", "Echipa aleasa de tine castiga turneul."]].map(([points, title, description]) => <Card key={title}><CardHeader><p className="text-3xl font-black text-emerald-600">{points}</p><CardTitle>{title}</CardTitle></CardHeader><CardContent><p className="text-sm text-slate-500">{description}</p></CardContent></Card>)}
      </div>
      <Card className="mt-6"><CardHeader><CardTitle>Reguli importante</CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-6 text-slate-600">
        <p>Predictiile se blocheaza automat cu o ora inainte de startul fiecarui meci.</p>
        <p>In fazele eliminatorii se foloseste scorul de la finalul celor 90 de minute, fara prelungiri si fara loviturile de departajare.</p>
        <p>Clasamentul este ordonat dupa puncte totale, scoruri exacte si apoi rezultate corecte. Participantii complet egali impart acelasi loc.</p>
        {contest?.rules && <p className="whitespace-pre-wrap border-t pt-3">{contest.rules}</p>}
      </CardContent></Card>
    </>
  );
}
