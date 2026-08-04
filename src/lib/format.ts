import { getField } from "./field";
import type { MemoryKind } from "./types";

const DAY = 86_400_000;

export function timeAgo(ts: number): string {
  const days = Math.floor((getField().now - ts) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 60) return "a month ago";
  if (days < 365) return `${Math.round(days / 30)} months ago`;
  const years = days / 365;
  return years < 1.5 ? "a year ago" : `${Math.round(years)} years ago`;
}

export function shortDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const KIND_LABEL: Record<MemoryKind, string> = {
  note: "Note",
  document: "Document",
  image: "Image",
  conversation: "Conversation",
  code: "Code",
  email: "Email",
  voice: "Voice",
  web: "Web clip",
  idea: "Idea",
  task: "Task",
};

export const SOURCE_LABEL: Record<string, string> = {
  obsidian: "Obsidian vault",
  git: "Git",
  helios: "Helios session",
  pdf: "PDF",
  chrome: "Chrome",
  gmail: "Gmail",
  whatsapp: "WhatsApp",
  screenshot: "Screenshot",
  photos: "Photos",
  voice: "Voice capture",
  meet: "Meeting",
  import: "Imported",
};

/** Temperature 0..1 → CSS color matching the shader ramp. */
export function tempColor(t: number): string {
  // cool #6C87AD → neutral #DCE6F4 → warm #FFC98F
  const lerp = (a: number, b: number, x: number) => Math.round(a + (b - a) * x);
  if (t < 0.5) {
    const x = t / 0.5;
    return `rgb(${lerp(108, 220, x)}, ${lerp(135, 230, x)}, ${lerp(173, 244, x)})`;
  }
  const x = (t - 0.5) / 0.5;
  return `rgb(${lerp(220, 255, x)}, ${lerp(230, 201, x)}, ${lerp(244, 143, x)})`;
}
