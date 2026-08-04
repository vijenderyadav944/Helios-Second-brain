import { NextResponse } from "next/server";
import { remember, status, type RememberInput } from "@/server/vault/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RememberInput>;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "A memory needs a title." }, { status: 400 });
    }
    const result = remember({
      title: body.title.trim(),
      body: body.body ?? "",
      kind: body.kind ?? "note",
      tags: body.tags ?? [],
      spaceName: body.spaceName ?? null,
      source: body.source,
      privacy: body.privacy,
    });
    return NextResponse.json({ ...result, status: status() });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Could not write the memory.";
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
