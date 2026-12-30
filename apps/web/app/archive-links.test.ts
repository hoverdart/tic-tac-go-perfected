import { describe, expect, it } from "vitest";
import { buildArchiveLinkMarkup } from "./archive-links";

describe("compact archive markup", () => {
  it("preserves all dates, titles and status as crawlable anchors", () => {
    const entries = Array.from({ length: 463 }, (_, index) => ({ puzzle_date: new Date(Date.UTC(2025, 0, index + 1)).toISOString().slice(0, 10), puzzle_title: `Puzzle ${index}`, status: "solved" as const }));
    const markup = buildArchiveLinkMarkup(entries);
    expect(markup.match(/<a href=/g)).toHaveLength(463);
    for (const entry of entries) expect(markup).toContain(`href="/solutions/${entry.puzzle_date}"`);
    expect(markup).toContain("Puzzle 462 (solved)");
  });
  it("escapes data rather than letting titles or dates create markup or attributes", () => {
    const markup = buildArchiveLinkMarkup([{ puzzle_date: '" onclick="alert(1)', puzzle_title: null, status: "solved" }, { puzzle_date: "2026-12-30", puzzle_title: '<img src=x onerror=alert(1)> & "', status: "solved" }]);
    expect(markup).not.toContain("onclick");
    expect(markup).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;');
    expect(markup).not.toContain('<img');
    expect(markup.match(/<a /g)).toHaveLength(1);
  });
});
