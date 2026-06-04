import { Medal } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";

export const metadata = { title: "Clasament" };

export default async function RankingPage() {
  const { participant } = await requireParticipant();
  const participants = await db.participant.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ totalPoints: "desc" }, { exactScoresCount: "desc" }, { correctOutcomesCount: "desc" }],
    include: { user: true, championTeam: true },
  });
  return (
    <>
      <PageHeader eyebrow="Clasament general" title="Cursa pentru trofeu" description="Egalitatile impart acelasi loc." />
      <Card><CardContent className="p-0"><Table><thead><tr><Th>Loc</Th><Th>Participant</Th><Th>Campioana</Th><Th>Puncte</Th><Th>Exacte</Th><Th>Rezultate</Th></tr></thead><tbody>
        {participants.map((entry, index) => <tr key={entry.id} className={entry.id === participant.id ? "bg-emerald-50" : ""}><Td><span className="inline-flex items-center gap-1 font-black">{index < 3 && <Medal className="size-4 text-amber-500" />}{entry.rankingPosition ?? index + 1}</span></Td><Td className="font-semibold">{entry.user.name}{entry.id === participant.id && <span className="ml-2 text-xs text-emerald-700">(tu)</span>}</Td><Td>{entry.championTeam?.name ?? "-"}</Td><Td className="font-black">{entry.totalPoints}</Td><Td>{entry.exactScoresCount}</Td><Td>{entry.correctOutcomesCount}</Td></tr>)}
      </tbody></Table></CardContent></Card>
    </>
  );
}
