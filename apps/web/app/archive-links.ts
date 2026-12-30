import type { HistoryEntry } from "./game-view";
import { isIsoDate } from "./solution-data";

function escapeText(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

// Server-only compact HTML: the archive links must remain discoverable without
// hydrating hundreds of Link components. The URL is date-only and every
// data-derived character used in markup is escaped. Reject invalid dates.
export function buildArchiveLinkMarkup(entries: HistoryEntry[]): string {
  return entries.filter((entry) => isIsoDate(entry.puzzle_date)).map((entry) => {
    const date = entry.puzzle_date;
    const title = escapeText(`${entry.puzzle_date}${entry.puzzle_title ? ` — ${entry.puzzle_title}` : ""} (${entry.status})`);
    return `<a href="/solutions/${date}">${title}</a>`;
  }).join("");
}
