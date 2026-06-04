import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, CalendarClock, Medal, ShieldCheck, Target } from "lucide-react";
import { db } from "@/lib/db";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { buttonClassName } from "@/components/ui/button";

export default async function HomePage() {
  await connection();
  const [contest, leaders] = await Promise.all([
    db.contest.findFirst(),
    db.participant.findMany({
      where: { status: "ACTIVE" },
      orderBy: [
        { totalPoints: "desc" },
        { exactScoresCount: "desc" },
        { correctOutcomesCount: "desc" },
      ],
      take: 3,
      include: { user: true, championTeam: true },
    }),
  ]);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 lg:px-8">
        <Logo light />
        <div className="flex gap-2">
          <Link href="/login" className={buttonClassName({ variant: "ghost", className: "text-white hover:bg-white/10 hover:text-white" })}>
            Autentificare
          </Link>
          <Link href="/inregistrare" className={buttonClassName()}>
            Inscrie-te
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-y border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(16,185,129,0.28),transparent_35%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-28">
          <div>
            <Badge tone="open">Cupa Mondiala 2026</Badge>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              Fiecare scor conteaza. Cine citeste cel mai bine turneul?
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              Alege campioana, prezice scorurile si urmareste clasamentul in timp real.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/inregistrare" className={buttonClassName({ size: "lg" })}>
                Intra in concurs <ArrowRight className="size-4" />
              </Link>
              <Link href="/regulament" className={buttonClassName({ variant: "outline", size: "lg", className: "border-white/20 bg-white/5 text-white hover:bg-white/10" })}>
                Vezi regulile
              </Link>
            </div>
            {contest && (
              <p className="mt-6 flex items-center gap-2 text-sm text-slate-400">
                <CalendarClock className="size-4 text-emerald-400" />
                Inscrierile sunt deschise pana la {contest.registrationDeadline.toLocaleDateString("ro-RO")}.
              </p>
            )}
          </div>

          <Card className="border-white/10 bg-white/5 text-white backdrop-blur">
            <CardContent className="p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Live standings</p>
                  <h2 className="mt-1 text-2xl font-black">Top 3</h2>
                </div>
                <Medal className="size-8 text-amber-400" />
              </div>
              <div className="space-y-3">
                {leaders.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/20 p-8 text-center text-sm text-slate-400">
                    Clasamentul va aparea dupa inscrierea participantilor.
                  </p>
                ) : (
                  leaders.map((leader, index) => (
                    <div key={leader.id} className="flex items-center gap-4 rounded-xl bg-white/10 p-4">
                      <span className="grid size-10 place-items-center rounded-full bg-emerald-500 font-black">
                        {leader.rankingPosition ?? index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{leader.user.name}</p>
                        <p className="text-xs text-slate-400">{leader.exactScoresCount} scoruri exacte</p>
                      </div>
                      <strong className="text-xl">{leader.totalPoints}p</strong>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-14 sm:grid-cols-3 lg:px-8">
        {[
          [Target, "Predictii rapide", "Introdu scorurile direct de pe telefon, pana cu o ora inainte de meci."],
          [ShieldCheck, "Reguli transparente", "Punctele sunt calculate automat si pot fi verificate dupa fiecare meci."],
          [Medal, "Clasament live", "Urmareste cine conduce dupa fiecare rezultat oficial."],
        ].map(([Icon, title, description]) => {
          const FeatureIcon = Icon as typeof Target;
          return (
            <div key={title as string} className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <FeatureIcon className="size-6 text-emerald-400" />
              <h3 className="mt-4 font-bold">{title as string}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description as string}</p>
            </div>
          );
        })}
      </section>
    </main>
  );
}
