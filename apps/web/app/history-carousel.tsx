"use client";

import { GardenLink as Link } from "./garden-shell";
import { useEffect, useRef, useState } from "react";
import type { HistoryEntry } from "./game-view";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function formatShortDate(date: string): string {
  const [, month, day] = date.split("-");
  if (!month || !day) return date;
  return `${MONTHS[Number(month) - 1] ?? month} ${Number(day)}`;
}

function statusIcon(status: HistoryEntry["status"]): string {
  if (status === "solved") return "✓";
  if (status === "failed") return "!";
  return "–";
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<HistoryEntry>;
  return (
    typeof entry.puzzle_date === "string" &&
    ["pending", "solved", "unsolved", "failed"].includes(entry.status ?? "") &&
    (entry.puzzle_title === null || typeof entry.puzzle_title === "string")
  );
}

type Props = {
  initialHistory: HistoryEntry[];
  currentDate: string;
  isTodayPage: boolean;
  loadSharedHistory: boolean;
  optimized?: boolean;
};

export function HistoryCarousel({
  initialHistory,
  currentDate,
  isTodayPage,
  loadSharedHistory,
  optimized = false,
}: Props) {
  const [history, setHistory] = useState(initialHistory);

  const [loadState, setLoadState] = useState<"idle" | "loading" | "loaded" | "error">("idle");
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function loadAllHistory() {
    // Nearby links are already rendered on the server. Do not request the full
    // archive just for landing on a historical solution or crawling the page.
    if (!loadSharedHistory || pending.current || loadState === "loaded") return;
    const controller = new AbortController();
    pending.current = controller;
    setLoadState("loading");
    try {
      const response = await fetch("/api/solutions/history", { signal: controller.signal });
      if (!response.ok) throw new Error("History unavailable");
      const value: unknown = await response.json();
      if (!Array.isArray(value)) throw new Error("Invalid history");
      const entries = value.filter(isHistoryEntry);
      if (!entries.length && initialHistory.length) throw new Error("Empty history");
      if (!controller.signal.aborted) {
        setHistory(entries);
        setLoadState("loaded");
      }
    } catch {
      // Keep the available nearby links; allow deliberate retry, never poll.
      if (!controller.signal.aborted) setLoadState("error");
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  if (history.length === 0 && !loadSharedHistory) return null;

  return (
    <nav className="history-carousel" aria-label="Past solutions">
      <div className="history-header">
        <p className="history-label">Past Solutions</p>
        {!isTodayPage && (
          <Link className="history-today-btn" href="/" prefetch={false}>
            Today ↩
          </Link>
        )}
      </div>
      <div className="history-resources">
        <Link href="/how-to-solve-tic-tac-go" prefetch={false}>Learn solving strategies</Link>
        <Link href="/custom-tic-tac-go-solver" prefetch={false}>Solve your own board</Link>
        <Link href="/optimized-solutions" prefetch={false}>Optimized solutions</Link>
      </div>
      {loadSharedHistory && loadState !== "loaded" && (
        <div className="history-resources">
          <button type="button" className="history-today-btn" onClick={loadAllHistory} disabled={loadState === "loading"}>
            {loadState === "loading" ? "Loading past solutions…" : loadState === "error" ? "Retry loading all past solutions" : "Show all past solutions"}
          </button>
          {loadState === "error" && <span role="status">The full history is unavailable. Nearby solutions still work.</span>}
          <Link href="/#past-solutions" prefetch={false}>Open the complete archive</Link>
        </div>
      )}
      {history.length > 0 && (
        <div className="history-scroll">
          {history.map((entry) => {
            const isActive = entry.puzzle_date === currentDate;
            return (
              <Link
                key={entry.puzzle_date}
                href={`/solutions/${entry.puzzle_date}${optimized ? "/optimized" : ""}`}
                prefetch={false}
                className={[
                  "history-tile",
                  `history-tile-${entry.status}`,
                  isActive ? "history-tile-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={isActive ? "page" : undefined}
                aria-label={`${entry.puzzle_title ?? formatShortDate(entry.puzzle_date)} — ${entry.status}`}
              >
                <span className="history-tile-title">
                  {entry.puzzle_title ?? "—"}
                </span>
                <span className="history-tile-date">
                  {formatShortDate(entry.puzzle_date)}
                </span>
                <span className="history-tile-icon" aria-hidden="true">
                  {statusIcon(entry.status)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
