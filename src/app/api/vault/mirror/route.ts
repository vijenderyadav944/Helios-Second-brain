import { NextResponse } from "next/server";
import { mirror, status } from "@/server/vault/service";
import type { Corpus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { corpus?: Corpus };
    if (!body.corpus) {
      return NextResponse.json({ error: "Nothing to write." }, { status: 400 });
    }
    const result = mirror(body.corpus);
    return NextResponse.json({ ...result, status: status() });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Could not write to the vault.";
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
