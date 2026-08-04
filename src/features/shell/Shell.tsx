"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useHelios } from "@/lib/store";
import { useVault } from "@/lib/vaultStore";
import { getField } from "@/lib/field";
import { camInfo } from "@/features/universe/camInfo";
import type { ViewId } from "@/lib/types";
import { TopBar } from "./TopBar";
import { Rail } from "./Rail";
import { Graticule } from "./Graticule";
import { AskBar } from "./AskBar";
import { BootVeil } from "./BootVeil";
import { HoverCard } from "./HoverCard";
import { WorldLabels } from "./WorldLabels";
import { Inspector } from "@/features/inspector/Inspector";
import { AskOverlay } from "@/features/ask/AskOverlay";
import { TimeScale } from "@/features/timeline/TimeScale";
import { SpacePanel } from "@/features/space/SpacePanel";
import { InboxPanel } from "@/features/import/InboxPanel";
import { ImportVeil } from "@/features/import/ImportVeil";
import { VaultPanel } from "@/features/vault/VaultPanel";

const Universe = dynamic(() => import("@/features/universe/Universe"), { ssr: false });

const VIEW_KEYS: Record<string, ViewId> = {
  "1": "cosmos",
  "2": "graph",
  "3": "timeline",
  "4": "spaces",
  "5": "inbox",
  "6": "vault",
};

export function Shell() {
  const hoveredId = useHelios((s) => s.hoveredId);
  const hoveredSpaceId = useHelios((s) => s.hoveredSpaceId);
  // A different corpus is a different sky — rebuild everything around it.
  const fieldVersion = useVault((s) => s.fieldVersion);
  const refresh = useVault((s) => s.refresh);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Development affordance: lets the screenshot script drive the app the way a
  // person would, without guessing at pixel coordinates for stars.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    Object.assign(window, {
      __helios: { useHelios, useVault, getField },
      __heliosCamInfo: camInfo,
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useHelios.getState();
      const target = e.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (s.askOpen) s.closeAsk();
        else s.openAsk();
        return;
      }
      if (e.key === "Escape") {
        if (s.askOpen) s.closeAsk();
        else if (s.selectedId) s.select(null);
        else if (s.view !== "cosmos") s.setView("cosmos");
        return;
      }
      if (typing) return;
      const v = VIEW_KEYS[e.key];
      if (v && !e.ctrlKey && !e.metaKey && !e.altKey) s.setView(v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main
      className="relative h-dvh w-dvw overflow-hidden"
      style={{
        background: "var(--void-deep)",
        cursor: hoveredId || hoveredSpaceId ? "pointer" : undefined,
      }}
    >
      <div key={fieldVersion} className="absolute inset-0">
        <Universe />
        <WorldLabels />
        <TimeScale />
        <SpacePanel />
        <Inspector />
        <HoverCard />
      </div>
      <Graticule />
      <TopBar />
      <Rail />
      <InboxPanel />
      <VaultPanel />
      <AskBar />
      <AskOverlay />
      <ImportVeil />
      <BootVeil />
    </main>
  );
}
