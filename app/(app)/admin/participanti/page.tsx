import Link from "next/link";
import {
  addParticipantAction,
  resetParticipantPasswordAction,
  toggleParticipantAction,
} from "@/app/actions/admin";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/lib/db";

export default async function ParticipantsAdminPage() {
  const participants = await db.participant.findMany({ orderBy: { createdAt: "desc" }, include: { user: true, championTeam: true } });
  return (
    <>
      <PageHeader eyebrow="Administrare" title="Participanti" description={`${participants.length} conturi inscrise`} />
      <Card className="mb-6"><CardContent className="p-5">
        <form action={addParticipantAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label className="space-y-1"><span className="text-xs font-bold uppercase text-slate-500">Nume</span><Input name="name" required minLength={2} /></label>
          <label className="space-y-1"><span className="text-xs font-bold uppercase text-slate-500">Email</span><Input name="email" type="email" required /></label>
          <label className="space-y-1"><span className="text-xs font-bold uppercase text-slate-500">Parola temporara</span><Input name="password" type="password" required minLength={8} /></label>
          <SubmitButton>Adauga</SubmitButton>
        </form>
      </CardContent></Card>
      <Card><CardContent className="p-0"><Table><thead><tr><Th>Nume</Th><Th>Email</Th><Th>Campioana</Th><Th>Puncte</Th><Th>Status</Th><Th>Parola</Th><Th>Actiune</Th></tr></thead><tbody>{participants.map((participant) => <tr key={participant.id}><Td className="font-semibold">{participant.user.name}</Td><Td>{participant.user.email}</Td><Td>{participant.championTeam?.name ?? "-"}</Td><Td>{participant.totalPoints}</Td><Td><Badge tone={participant.status === "ACTIVE" ? "open" : "danger"}>{participant.status}</Badge></Td><Td><form action={resetParticipantPasswordAction} className="flex flex-wrap items-center gap-2"><input type="hidden" name="participantId" value={participant.id} /><Input className="w-40" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Parola temporara" /><SubmitButton variant="outline" pendingLabel="...">Reseteaza</SubmitButton></form></Td><Td><div className="flex flex-wrap gap-2"><Link href={`/admin/participanti/${participant.id}`} className={buttonClassName({ variant: "secondary" })}>Editeaza</Link><form action={toggleParticipantAction}><input type="hidden" name="participantId" value={participant.id} /><input type="hidden" name="status" value={participant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} /><SubmitButton variant="outline" pendingLabel="...">{participant.status === "ACTIVE" ? "Suspenda" : "Activeaza"}</SubmitButton></form></div></Td></tr>)}</tbody></Table></CardContent></Card>
    </>
  );
}
