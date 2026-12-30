import { buildArchiveLinkMarkup } from "./archive-links";
import { getPreferredTodaySolution } from "./preferred-solution";
import type { Metadata } from "next";
import { GameView } from "./game-view";
import { getOptimizedSolutions, matchesOptimizedBoard } from "./optimized-solution-data";
import {
  formatLongDate,
  getFullHistory,
  nearbyHistory,
  solutionMetaDescription,
} from "./solution-data";

export const dynamic = "force-static";
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { solution } = await getPreferredTodaySolution();
  return {
    title: `Tic Tac Go Solution Today – ${formatLongDate(solution.puzzle_date)}`,
    description: solutionMetaDescription(solution, true),
    alternates: {
      canonical: "/",
    },
  };
}

export default async function Home() {
  const [{ solution, isDemo }, history, optimizedSolutions] = await Promise.all([
    getPreferredTodaySolution(),
    getFullHistory(),
    getOptimizedSolutions(),
  ]);
  const recentHistory = nearbyHistory(history, solution.puzzle_date);
  const optimized = optimizedSolutions.find((row) => row.puzzle_date === solution.puzzle_date) ?? null;

  return (
    <main className="page">
      <section className="game-scene">
        <GameView
          initialSolution={solution}
          history={recentHistory}
          isDemo={isDemo}
          isTodayPage
          optimized={!isDemo && matchesOptimizedBoard(solution, optimized) && optimized ? { moveCount: optimized.moves.length, optimalityProven: optimized.optimality_proven } : undefined}
        />

        {history.length > 0 && (
          <details className="history-archive-list" id="past-solutions">
            <summary>Browse all {history.length} past solutions</summary>
            <nav aria-label="All daily solutions" dangerouslySetInnerHTML={{ __html: buildArchiveLinkMarkup(history) }} />
          </details>
        )}

        <footer className="site-footer">
          <span>Daily board capture and verified replay.</span>
          <span>
            Built by{" "}
            <a href="https://www.abdullahwaris.com" target="_blank" rel="noopener noreferrer">Abdullah</a>
            {" & "}
            <a href="https://www.shauryav.com/" target="_blank" rel="noopener noreferrer">Shaurya</a>
          </span>
        </footer>
      </section>
    </main>
  );
}
