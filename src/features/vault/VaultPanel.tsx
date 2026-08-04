"use client";

import { useEffect, useState } from "react";
import { useHelios } from "@/lib/store";
import { useVault, type VaultMode } from "@/lib/vaultStore";
import { IconShield, IconVault } from "@/features/shell/Icons";

/**
 * The vault panel.
 *
 * Memory kept as markdown in a folder you own is the whole privacy argument,
 * so this screen says plainly where it lives, which direction it flows, and
 * what is on disk right now.
 */

export function VaultPanel() {
  const view = useHelios((s) => s.view);
  const status = useVault((s) => s.status);
  const busy = useVault((s) => s.busy);
  const error = useVault((s) => s.error);
  const notice = useVault((s) => s.notice);
  const demo = useVault((s) => s.demo);
  const refresh = useVault((s) => s.refresh);
  const connect = useVault((s) => s.connect);
  const disconnect = useVault((s) => s.disconnect);
  const setMode = useVault((s) => s.setMode);
  const backup = useVault((s) => s.backup);
  const clearNotice = useVault((s) => s.clearNotice);

  const [path, setPath] = useState("");
  const [mode, setPendingMode] = useState<VaultMode>("primary");

  useEffect(() => {
    if (view === "vault" && !status) void refresh();
  }, [view, status, refresh]);

  useEffect(() => {
    if (status?.suggested && !path) setPath(status.suggested);
    if (status?.mode) setPendingMode(status.mode);
  }, [status, path]);

  if (view !== "vault") return null;

  const connected = !!status?.connected;

  return (
    <aside className="glass panel panel-left z-30" aria-label="Vault">
      <header className="p-5 pb-4">
        <div className="eyebrow" style={{ color: "var(--solar)" }}>
          Vault
        </div>
        <h2 className="display mt-1.5" style={{ fontSize: 24, color: "var(--starlight)" }}>
          {connected ? "Memory on disk" : "Keep this in a folder you own"}
        </h2>
        <p className="mt-1.5" style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--dim)" }}>
          Every memory is a markdown note in an Obsidian vault. Edit one there and the
          sky agrees on the next read. Delete it and Helios forgets.
        </p>
      </header>

      <div className="panel-scroll border-t px-5 py-4" style={{ borderColor: "var(--line)" }}>
        {connected && status ? (
          <>
            <div className="eyebrow mb-2">Connected to</div>
            <div
              className="mono break-all rounded-lg px-3 py-2.5"
              style={{
                fontSize: 11,
                lineHeight: 1.5,
                color: "var(--starlight)",
                border: "1px solid var(--line)",
                background: "rgba(214,228,248,0.03)",
              }}
            >
              {status.stats?.folder ?? status.path}
            </div>

            {status.stats && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Stat label="notes" value={status.stats.notes} />
                <Stat label="links" value={status.stats.links} />
                <Stat label="private" value={status.stats.private} />
              </div>
            )}

            <div className="eyebrow mb-2 mt-5">Direction</div>
            <div className="flex flex-col gap-1.5">
              <ModeOption
                active={status.mode === "primary"}
                title="Vault is the memory"
                detail="The sky is drawn from these notes. Writes go straight to disk."
                onClick={() => void setMode("primary")}
              />
              <ModeOption
                active={status.mode === "mirror"}
                title="Vault is a backup"
                detail="The sky stays as it is; the vault receives a copy on demand."
                onClick={() => void setMode("mirror")}
              />
            </div>

            {status.lastSync && (
              <div className="mono mt-3" style={{ fontSize: 10, color: "var(--faint)" }}>
                last written {status.lastSync.replace("T", " ")}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => void backup()}
                disabled={busy !== null}
                className="flex-1 rounded-lg py-2.5 transition-colors disabled:opacity-50"
                style={{
                  fontSize: 12,
                  color: "var(--solar)",
                  border: "1px solid rgba(242,182,90,0.35)",
                  background: "rgba(242,182,90,0.06)",
                }}
              >
                {busy === "syncing" ? "Writing…" : "Write everything to vault"}
              </button>
              <button
                onClick={() => void refresh()}
                disabled={busy !== null}
                className="rounded-lg px-3 py-2.5 transition-colors disabled:opacity-50"
                style={{ fontSize: 12, color: "var(--dim)", border: "1px solid var(--line)" }}
              >
                Reload
              </button>
            </div>
            <button
              onClick={() => void disconnect()}
              disabled={busy !== null}
              className="mt-2 w-full rounded-lg py-2 transition-colors disabled:opacity-50"
              style={{ fontSize: 11.5, color: "var(--faint)", border: "1px solid var(--line)" }}
            >
              Disconnect
            </button>
          </>
        ) : (
          <>
            <div className="eyebrow mb-2">Vault folder</div>
            <input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="C:\Users\you\Documents\Helios Vault"
              spellCheck={false}
              className="mono w-full rounded-lg px-3 py-2.5 outline-none"
              style={{
                fontSize: 11,
                color: "var(--starlight)",
                border: "1px solid var(--line)",
                background: "rgba(214,228,248,0.03)",
                caretColor: "var(--solar)",
              }}
              aria-label="Vault folder path"
            />
            <p className="mt-2" style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--faint)" }}>
              Helios creates a <span className="mono">Helios/</span> folder inside it and leaves
              the rest of your vault alone.
            </p>

            {status?.detected && status.detected.length > 0 && (
              <>
                <div className="eyebrow mb-2 mt-4">Obsidian vaults found</div>
                <div className="flex flex-col gap-1">
                  {status.detected.slice(0, 4).map((candidate) => (
                    <button
                      key={candidate}
                      onClick={() => setPath(candidate)}
                      className="mono truncate rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
                      style={{ fontSize: 10.5, color: "var(--dim)" }}
                      title={candidate}
                    >
                      {candidate}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="eyebrow mb-2 mt-5">Use it as</div>
            <div className="flex flex-col gap-1.5">
              <ModeOption
                active={mode === "primary"}
                title="The memory itself"
                detail="Read the sky from these notes."
                onClick={() => setPendingMode("primary")}
              />
              <ModeOption
                active={mode === "mirror"}
                title="A backup"
                detail="Keep the current sky and write a copy here."
                onClick={() => setPendingMode("mirror")}
              />
            </div>

            <button
              onClick={() => void connect(path, mode)}
              disabled={busy !== null || !path.trim()}
              className="mt-5 w-full rounded-lg py-3 transition-colors disabled:opacity-40"
              style={{
                fontSize: 12.5,
                color: "var(--solar)",
                border: "1px solid rgba(242,182,90,0.35)",
                background: "rgba(242,182,90,0.06)",
              }}
            >
              {busy === "connecting" ? "Opening…" : "Connect vault"}
            </button>
          </>
        )}

        {(error || notice) && (
          <button
            onClick={clearNotice}
            className="mt-4 w-full rounded-lg px-3 py-2.5 text-left"
            style={{
              fontSize: 11.5,
              lineHeight: 1.5,
              color: error ? "#F0A57E" : "var(--dim)",
              border: `1px solid ${error ? "rgba(240,165,126,0.3)" : "var(--line)"}`,
              background: error ? "rgba(240,165,126,0.05)" : "transparent",
            }}
          >
            {error ?? notice}
          </button>
        )}

        {demo && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-lg px-3 py-2.5"
            style={{ border: "1px dashed var(--line-strong)" }}
          >
            <span style={{ color: "var(--faint)", flexShrink: 0, marginTop: 1 }}>
              <IconVault size={14} />
            </span>
            <span style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--faint)" }}>
              You&apos;re looking at the demo sky — a sample corpus, not your notes. Connect a
              vault to see your own.
            </span>
          </div>
        )}
      </div>

      <footer
        className="flex items-center gap-2.5 border-t p-4"
        style={{ borderColor: "var(--line)" }}
      >
        <span style={{ color: "var(--solar)" }}>
          <IconShield size={14} />
        </span>
        <span style={{ fontSize: 11, lineHeight: 1.45, color: "var(--faint)" }}>
          Nothing here leaves this machine. Notes marked{" "}
          <span className="mono">privacy: private</span> are never sent to a cloud model.
        </span>
      </footer>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="rounded-lg px-2.5 py-2"
      style={{ border: "1px solid var(--line)", background: "rgba(214,228,248,0.02)" }}
    >
      <div className="mono" style={{ fontSize: 15, color: "var(--starlight)" }}>
        {value.toLocaleString()}
      </div>
      <div className="eyebrow mt-0.5" style={{ fontSize: 8.5 }}>
        {label}
      </div>
    </div>
  );
}

function ModeOption({
  active,
  title,
  detail,
  onClick,
}: {
  active: boolean;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors"
      style={{
        border: `1px solid ${active ? "rgba(242,182,90,0.35)" : "var(--line)"}`,
        background: active ? "rgba(242,182,90,0.05)" : "transparent",
      }}
    >
      <span
        aria-hidden
        className="mt-[3px] shrink-0 rounded-full"
        style={{
          width: 7,
          height: 7,
          background: active ? "var(--solar)" : "transparent",
          border: active ? "none" : "1px solid var(--line-strong)",
          boxShadow: active ? "0 0 8px rgba(242,182,90,0.7)" : "none",
        }}
      />
      <span>
        <span
          className="block"
          style={{ fontSize: 12.5, color: active ? "var(--starlight)" : "var(--dim)" }}
        >
          {title}
        </span>
        <span className="mt-0.5 block" style={{ fontSize: 11, lineHeight: 1.45, color: "var(--faint)" }}>
          {detail}
        </span>
      </span>
    </button>
  );
}
