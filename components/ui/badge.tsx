import { cn } from "@/lib/utils";

const styles = {
  open: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  locked: "bg-amber-50 text-amber-700 ring-amber-600/20",
  finished: "bg-blue-50 text-blue-700 ring-blue-600/20",
  neutral: "bg-slate-100 text-slate-700 ring-slate-500/20",
  danger: "bg-red-50 text-red-700 ring-red-600/20",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof styles;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        styles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
