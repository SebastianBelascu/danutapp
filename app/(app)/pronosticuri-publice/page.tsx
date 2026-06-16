import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import { db } from "@/lib/db";
import { formatRomaniaDate } from "@/lib/time";

export const metadata = { title: "Pronosticuri publice" };

export default async function PublicPredictionsPage() {
  const now = new Date();
  const [matches, participants] = await Promise.all([
    db.match.findMany({
      where: { predictionDeadlineUtc: { lte: now } },
      orderBy: { kickoffUtc: "desc" },
      include: {
        homeTeam: true,
        awayTeam: true,
        predictions: { include: { participant: { include: { user: true } } } },
      },
    }),
    db.participant.findMany({
      where: { status: "ACTIVE" },
      orderBy: { user: { name: "asc" } },
      include: { user: true },
    }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Transparenta totala"
        title="Pronosticuri publice"
        description="Dupa blocarea unui meci, vezi pronosticul fiecarui participant."
      />
      <div className="space-y-5">
        {matches.length === 0 && (
          <EmptyState
            title="Nu exista meciuri blocate"
            description="Pronosticurile devin publice dupa deadline-ul fiecarui meci."
          />
        )}
        {matches.map((match) => {
          const predictions = new Map(
            match.predictions.map((prediction) => [
              prediction.participantId,
              prediction,
            ]),
          );
          const isLive = match.status === "LIVE";
          const isFinished = match.status === "FINISHED";

          return (
            <Card key={match.id}>
              <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge
                      tone={
                        isLive ? "danger" : isFinished ? "finished" : "locked"
                      }
                    >
                      {isLive ? "Live" : isFinished ? "Final" : "Blocat"}
                    </Badge>
                    {match.stage && <Badge>{match.stage}</Badge>}
                  </div>
                  <CardTitle>
                    {match.homeTeam.name} - {match.awayTeam.name}
                  </CardTitle>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatRomaniaDate(match.kickoffUtc)}
                  </p>
                </div>
                {(isLive || isFinished) && (
                  <div className="rounded-lg bg-slate-50 px-4 py-3 text-center">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      {isLive ? "Scor live" : "Final"}
                    </p>
                    <p className="text-2xl font-black">
                      {match.homeScore ?? "-"} : {match.awayScore ?? "-"}
                    </p>
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <thead>
                    <tr>
                      <Th>Participant</Th>
                      <Th>Pronostic</Th>
                      <Th>Puncte</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((participant) => {
                      const prediction = predictions.get(participant.id);
                      return (
                        <tr key={participant.id}>
                          <Td className="font-semibold">
                            {participant.user.name}
                          </Td>
                          <Td className="font-black">
                            {prediction
                              ? `${prediction.predictedHomeScore} : ${prediction.predictedAwayScore}`
                              : "Fara pronostic"}
                          </Td>
                          <Td>
                            {isFinished ? (
                              <Badge
                                tone={
                                  prediction?.pointsAwarded === 3
                                    ? "open"
                                    : prediction?.pointsAwarded === 1
                                      ? "finished"
                                      : "neutral"
                                }
                              >
                                {prediction?.pointsAwarded ?? 0} puncte
                              </Badge>
                            ) : (
                              <Badge tone="locked">In asteptare</Badge>
                            )}
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
