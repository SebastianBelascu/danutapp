import { syncMatches } from "@/lib/sync";

export const maxDuration = 60;

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  if (
    !process.env.CRON_SECRET ||
    authorization !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return Response.json({ error: "Neautorizat" }, { status: 401 });
  }

  try {
    const result = await syncMatches();
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Sincronizare esuata" },
      { status: 500 },
    );
  }
}
