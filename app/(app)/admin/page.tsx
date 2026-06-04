import { formatInTimeZone } from "date-fns-tz";
import { updateContestAction, validateChampionAction } from "@/app/actions/admin";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import { ROMANIA_TIMEZONE } from "@/lib/time";

export const metadata = { title: "Administrare" };
const inputDate = (date: Date) => formatInTimeZone(date, ROMANIA_TIMEZONE, "yyyy-MM-dd'T'HH:mm");

export default async function AdminPage() {
  const [contest, teams] = await Promise.all([db.contest.findFirst({ include: { officialChampionTeam: true } }), db.team.findMany({ orderBy: { name: "asc" } })]);
  if (!contest) return <p>Ruleaza seed-ul pentru a initializa concursul.</p>;
  return (
    <>
      <PageHeader eyebrow="Administrare" title="Configuratia concursului" description="Toate orele introduse aici sunt interpretate in Europe/Bucharest." />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card><CardHeader><CardTitle>Setari generale</CardTitle></CardHeader><CardContent>
          <form action={updateContestAction} className="space-y-4">
            <label className="block space-y-1"><span className="text-sm font-semibold">Nume</span><Input name="name" defaultValue={contest.name} required /></label>
            <label className="block space-y-1"><span className="text-sm font-semibold">Start turneu</span><Input type="datetime-local" name="startDate" defaultValue={inputDate(contest.startDate)} required /></label>
            <label className="block space-y-1"><span className="text-sm font-semibold">Final turneu</span><Input type="datetime-local" name="endDate" defaultValue={inputDate(contest.endDate)} required /></label>
            <label className="block space-y-1"><span className="text-sm font-semibold">Deadline inscrieri</span><Input type="datetime-local" name="registrationDeadline" defaultValue={inputDate(contest.registrationDeadline)} required /></label>
            <label className="block space-y-1"><span className="text-sm font-semibold">Reguli suplimentare</span><textarea name="rules" rows={5} defaultValue={contest.rules ?? ""} /></label>
            <SubmitButton>Salveaza setarile</SubmitButton>
          </form>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Campioana oficiala</CardTitle></CardHeader><CardContent>
          <p className="mb-4 text-sm text-slate-500">Validarea recalculeaza bonusul de 10 puncte pentru toti participantii.</p>
          <form action={validateChampionAction} className="space-y-4">
            <select name="teamId" defaultValue={contest.officialChampionTeamId ?? ""} required><option value="" disabled>Selecteaza echipa</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select>
            <SubmitButton>Valideaza campioana</SubmitButton>
          </form>
        </CardContent></Card>
      </div>
    </>
  );
}
