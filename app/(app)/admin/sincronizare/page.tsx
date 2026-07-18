import { recalculateRankingsAction, runSyncAction } from "@/app/actions/admin";
import { PageHeader } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/lib/db";
import { formatRomaniaDate } from "@/lib/time";

export default async function SyncAdminPage() {
  const logs = await db.syncLog.findMany({ orderBy: { startedAt: "desc" }, take: 30 });
  return (
    <>
      <PageHeader eyebrow="Administrare" title="Sincronizare ESPN" description="Vercel Cron ruleaza automat la fiecare 15 minute, fara cheie API." />
      <Card className="mb-6"><CardHeader><CardTitle>Operatiuni manuale</CardTitle></CardHeader><CardContent><p className="mb-4 text-sm text-slate-500">Importa echipe, program, statusuri si rezultate. Recalcularea actualizeaza mai intai scorurile oficiale la 90 de minute, apoi reface punctajele.</p><div className="flex flex-wrap gap-3"><form action={runSyncAction}><SubmitButton pendingLabel="Se sincronizeaza...">Ruleaza sincronizarea</SubmitButton></form><form action={recalculateRankingsAction}><SubmitButton variant="outline" pendingLabel="Se actualizeaza si recalculeaza...">Recalculeaza clasamentul</SubmitButton></form></div></CardContent></Card>
      <Card><CardContent className="p-0"><Table><thead><tr><Th>Data</Th><Th>Status</Th><Th>Create</Th><Th>Update</Th><Th>Rezultate</Th><Th>Eroare</Th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><Td>{formatRomaniaDate(log.startedAt)}</Td><Td><Badge tone={log.status === "SUCCESS" ? "open" : log.status === "FAILED" ? "danger" : "locked"}>{log.status}</Badge></Td><Td>{log.matchesCreated}</Td><Td>{log.matchesUpdated}</Td><Td>{log.resultsChanged}</Td><Td className="max-w-xs truncate text-red-700">{log.error ?? "-"}</Td></tr>)}</tbody></Table></CardContent></Card>
    </>
  );
}
