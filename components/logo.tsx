import Link from "next/link";
import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2 font-black tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-emerald-500 text-white">
        <Trophy className="size-5" />
      </span>
      <span className={cn("text-lg text-slate-950", light && "text-white")}>
        Pronostic<span className="text-emerald-500">2026</span>
      </span>
    </Link>
  );
}
