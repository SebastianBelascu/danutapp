import { redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { selectChampionAction } from "@/app/actions/participant";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { requireParticipant } from "@/lib/session";

export const metadata = { title: "Alege campioana" };

export default async function ChampionPage() {
  const { participant } = await requireParticipant();
  if (participant.championLocked) redirect("/dashboard");
  const teams = await db.team.findMany({
    where: {
      OR: [
        { homeMatches: { some: { stage: "group stage" } } },
        { awayMatches: { some: { stage: "group stage" } } },
      ],
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-xl py-8">
      <Card>
        <CardHeader className="text-center">
          <Trophy className="mx-auto mb-3 size-10 text-amber-500" />
          <CardTitle className="text-2xl">Cine castiga Cupa Mondiala?</CardTitle>
          <p className="mt-2 text-sm text-slate-500">
            Alegerea se salveaza o singura data si valoreaza 10 puncte.
          </p>
        </CardHeader>
        <CardContent>
          {teams.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              Echipele nu au fost importate inca. Administratorul trebuie sa ruleze sincronizarea ESPN.
            </p>
          ) : (
            <form action={selectChampionAction} className="space-y-4">
              <select name="teamId" required defaultValue="">
                <option value="" disabled>Selecteaza echipa</option>
                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
              <SubmitButton className="w-full">Blocheaza alegerea</SubmitButton>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
