import { NextResponse } from "next/server";
import { connect, disconnect, setMode, status } from "@/server/vault/service";
import type { VaultMode } from "@/server/vault/paths";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(status());
  } catch (error) {
    return NextResponse.json({ error: message(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: string;
      path?: string;
      mode?: VaultMode;
    };

    if (body.action === "disconnect") return NextResponse.json(disconnect());
    if (body.action === "mode") {
      return NextResponse.json(setMode(body.mode === "mirror" ? "mirror" : "primary"));
    }

    const path = body.path?.trim();
    if (!path) {
      return NextResponse.json({ error: "A vault folder is required." }, { status: 400 });
    }
    return NextResponse.json(connect(path, body.mode === "mirror" ? "mirror" : "primary"));
  } catch (error) {
    return NextResponse.json({ error: message(error) }, { status: 500 });
  }
}

function message(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong reading the vault.";
}
