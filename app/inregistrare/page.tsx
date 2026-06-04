import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Inscriere" };

export default async function RegisterPage() {
  await connection();
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center"><Logo light /></div>
        <Card>
          <CardHeader><CardTitle>Inscrie-te in concurs</CardTitle></CardHeader>
          <CardContent><AuthForm mode="signup" /></CardContent>
        </Card>
      </div>
    </main>
  );
}
