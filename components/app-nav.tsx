import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  ClipboardPenLine,
  Eye,
  LayoutDashboard,
  LogOut,
  Shield,
  Trophy,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/dashboard", label: "Acasa", icon: LayoutDashboard },
  { href: "/predictii", label: "Predictii", icon: ClipboardPenLine },
  { href: "/rezultate", label: "Rezultate", icon: Trophy },
  { href: "/pronosticuri-publice", label: "Publice", icon: Eye },
  { href: "/clasament", label: "Clasament", icon: BarChart3 },
  { href: "/regulament", label: "Reguli", icon: BookOpen },
];

export function AppNav({
  name,
  isAdmin,
}: {
  name: string;
  isAdmin: boolean;
}) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              >
                <Icon className="size-4" />
                {label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                <Shield className="size-4" />
                Admin
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-600 sm:inline">
              {name}
            </span>
            <form action={logoutAction}>
              <Button variant="ghost" size="icon" aria-label="Iesi din cont">
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold text-slate-600"
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
