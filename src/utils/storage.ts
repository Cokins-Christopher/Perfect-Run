import { BestScore, GameState } from '../types/game';

const BEST_SCORE_KEY = 'perfectRun_bestScore';
const LAST_RUN_KEY = 'perfectRun_lastRun';
const STATS_KEY = 'perfect_run_stats_v1';

export type RunSummary = {
  date: string;
  netWorth: number;
  seed: string;
  constraintId: string | null;
  burnoutCount: number;
  finalSkills: { finance: number; sales: number; tech: number };
};

export type GameStats = {
  bestNetWorth: number;
  bestSeed: string;
  runsPlayed: number;
  averageNetWorth: number;
  bestByConstraint: Record<string, number>;
  last10Runs: RunSummary[];
};

export function getBestScore(): BestScore | null {
  const stored = localStorage.getItem(BEST_SCORE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveBestScore(netWorth: number, seed: string): boolean {
  const current = getBestScore();
  if (current && current.bestNetWorth >= netWorth) {
    return false; // Not a new best
  }

  const newBest: BestScore = {
    bestNetWorth: netWorth,
    bestSeed: seed,
    date: new Date().toISOString(),
  };

  localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(newBest));
  return true;
}

export function getLastRun(): any {
  const stored = localStorage.getItem(LAST_RUN_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveLastRun(state: any): void {
  localStorage.setItem(LAST_RUN_KEY, JSON.stringify(state));
}

export function clearLastRun(): void {
  localStorage.removeItem(LAST_RUN_KEY);
}

export function getStats(): GameStats | null {
  const stored = localStorage.getItem(STATS_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function updateStats(state: GameState): void {
  const netWorth = state.player.cash + state.portfolio.indexValue + state.portfolio.specValue + state.portfolio.bondValue;
  const currentStats = getStats();
  
  const runSummary: RunSummary = {
    date: new Date().toISOString(),
    netWorth,
    seed: state.run.seed,
    constraintId: state.run.constraint?.id || null,
    burnoutCount: state.player.burnoutCount,
    finalSkills: { ...state.player.skills },
  };

  let stats: GameStats;
  if (!currentStats) {
    stats = {
      bestNetWorth: netWorth,
      bestSeed: state.run.seed,
      runsPlayed: 1,
      averageNetWorth: netWorth,
      bestByConstraint: {},
      last10Runs: [runSummary],
    };
  } else {
    stats = {
      bestNetWorth: Math.max(currentStats.bestNetWorth, netWorth),
      bestSeed: netWorth > currentStats.bestNetWorth ? state.run.seed : currentStats.bestSeed,
      runsPlayed: currentStats.runsPlayed + 1,
      averageNetWorth: (currentStats.averageNetWorth * currentStats.runsPlayed + netWorth) / (currentStats.runsPlayed + 1),
      bestByConstraint: { ...currentStats.bestByConstraint },
      last10Runs: [...currentStats.last10Runs, runSummary].slice(-10),
    };
  }

  // Update best by constraint
  if (state.run.constraint) {
    const constraintId = state.run.constraint.id;
    if (!stats.bestByConstraint[constraintId] || netWorth > stats.bestByConstraint[constraintId]) {
      stats.bestByConstraint[constraintId] = netWorth;
    }
  }

  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

