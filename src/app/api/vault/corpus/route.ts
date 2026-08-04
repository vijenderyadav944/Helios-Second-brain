import { NextResponse } from "next/server";
import { corpus, status } from "@/server/vault/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = corpus();
    return NextResponse.json({ corpus: data, status: status() });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Could not read the vault.";
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
