import { AppNav } from "@/components/app-nav";
import { requireUser } from "@/lib/session";
import { connection } from "next/server";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const user = await requireUser();
  return (
    <>
      <AppNav name={user.name} isAdmin={user.role === "ADMIN"} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 pb-24 lg:px-8 lg:pb-8">
        {children}
      </main>
    </>
  );
}
