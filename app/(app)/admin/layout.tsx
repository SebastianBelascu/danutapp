import Link from "next/link";
import { Activity, Settings, Shield, Users } from "lucide-react";
import { requireAdmin } from "@/lib/session";

const links = [
  { href: "/admin", label: "Setari", icon: Settings },
  { href: "/admin/participanti", label: "Participanti", icon: Users },
  { href: "/admin/meciuri", label: "Meciuri", icon: Shield },
  { href: "/admin/sincronizare", label: "Sincronizare", icon: Activity },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <div className="mb-7 flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"><Icon className="size-4" />{label}</Link>)}
      </div>
      {children}
    </>
  );
}
