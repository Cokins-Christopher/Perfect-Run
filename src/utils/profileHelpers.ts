import { GameState } from "../types/game";
import { PlayerProfile, PlaystyleType, RunSummary } from "../types/profile";
import { calculateNetWorth } from "./gameLogic";

const PROFILE_KEY = "perfect_run_profile_v1";

export function getProfile(): PlayerProfile {
  const stored = localStorage.getItem(PROFILE_KEY);
  if (!stored) {
    return initializeProfile();
  }
  try {
    const profile = JSON.parse(stored);
    // Ensure all fields exist
    return {
      runsPlayed: profile.runsPlayed || 0,
      bestNetWorth: profile.bestNetWorth || 0,
      longestStreak: profile.longestStreak || 0,
      favoriteConstraint: profile.favoriteConstraint || null,
      playstyleStats: {
        investor: profile.playstyleStats?.investor || 0,
        grinder: profile.playstyleStats?.grinder || 0,
        hustler: profile.playstyleStats?.hustler || 0,
        builder: profile.playstyleStats?.builder || 0,
      },
      unlockedPerks: profile.unlockedPerks || [],
      perkPoints: profile.perkPoints || 0,
      prestigeLevel: profile.prestigeLevel || 0,
      challengeBadges: profile.challengeBadges || [],
      runHistory: profile.runHistory || [],
      totalNetWorth: profile.totalNetWorth || 0,
    };
  } catch {
    return initializeProfile();
  }
}

function initializeProfile(): PlayerProfile {
  return {
    runsPlayed: 0,
    bestNetWorth: 0,
    longestStreak: 0,
    favoriteConstraint: null,
    playstyleStats: {
      investor: 0,
      grinder: 0,
      hustler: 0,
      builder: 0,
    },
    unlockedPerks: [],
    perkPoints: 0,
    prestigeLevel: 0,
    challengeBadges: [],
    runHistory: [],
    totalNetWorth: 0,
  };
}

export function saveProfile(profile: PlayerProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function classifyPlaystyle(
  state: GameState,
  totalDays: number
): PlaystyleType {
  const daysInvested = state.run.log.filter(
    (e) => e.text.includes("Invested") || e.text.includes("Rebalanced")
  ).length;
  const daysWorked = state.run.log.filter(
    (e) => e.text.includes("Worked") || e.text.includes("Work as")
  ).length;
  const daysHustled = state.run.log.filter((e) =>
    e.text.includes("Side hustle")
  ).length;
  const daysBuildingStartup = state.run.log.filter((e) =>
    e.text.includes("Built startup")
  ).length;

  const investRatio = daysInvested / totalDays;
  const workRatio = daysWorked / totalDays;
  const hustleRatio = daysHustled / totalDays;
  const buildRatio = daysBuildingStartup / totalDays;

  // Portfolio distribution
  const totalPortfolio =
    state.portfolio.indexValue +
    state.portfolio.specValue +
    state.portfolio.bondValue;
  const portfolioRatio = totalPortfolio / (calculateNetWorth(state) || 1);

  // Classification logic
  if (buildRatio > 0.1 && daysBuildingStartup >= 5) {
    return "builder";
  }
  if (investRatio > 0.3 || portfolioRatio > 0.5) {
    return "investor";
  }
  if (hustleRatio > 0.2) {
    return "hustler";
  }
  if (workRatio > 0.4) {
    return "grinder";
  }

  // Default to most common action
  const ratios = [
    { type: "investor" as PlaystyleType, value: investRatio },
    { type: "grinder" as PlaystyleType, value: workRatio },
    { type: "hustler" as PlaystyleType, value: hustleRatio },
    { type: "builder" as PlaystyleType, value: buildRatio },
  ];
  ratios.sort((a, b) => b.value - a.value);
  return ratios[0].type;
}

export function generateRunTitle(
  state: GameState,
  playstyle: PlaystyleType,
  netWorth: number,
  profile: PlayerProfile
): string {
  const titles: string[] = [];

  // Playstyle-based
  if (playstyle === "investor")
    titles.push("The Investor", "Portfolio Master", "Market Wizard");
  if (playstyle === "grinder")
    titles.push("The Grinder", "9-to-5 Champion", "Steady Climb");
  if (playstyle === "hustler")
    titles.push("The Hustler", "Side Gig King", "Hustle Hard");
  if (playstyle === "builder")
    titles.push("The Builder", "Startup Founder", "Creator");

  // Performance-based
  if (netWorth > profile.bestNetWorth * 0.9)
    titles.push("Personal Best", "Record Breaker");
  if (state.player.burnoutCount >= 3)
    titles.push("Burnout Spiral", "The Struggle");
  if (state.player.burnoutCount === 0 && state.run.day === 100)
    titles.push("Perfect Run", "Flawless");
  if (netWorth > 250000) titles.push("The $250k Miracle", "Quarter Million");
  if (netWorth > 1000000) titles.push("The Millionaire", "Elite");

  // Constraint-based
  if (state.run.constraint?.id === "debt_start")
    titles.push("Debt Free", "From Zero");
  if (state.run.constraint?.id === "no_job")
    titles.push("Jobless Journey", "Independent");

  // Random selection
  return titles[Math.floor(Math.random() * titles.length)] || "The Run";
}

export function calculatePrestigeLevel(netWorth: number): number {
  if (netWorth >= 1000000) return 4;
  if (netWorth >= 250000) return 3;
  if (netWorth >= 100000) return 2;
  if (netWorth >= 50000) return 1;
  return 0;
}

export function calculateScore(
  netWorth: number,
  prestigeLevel: number
): number {
  return netWorth * (1 + 0.2 * prestigeLevel);
}

export function updateProfileAfterRun(
  state: GameState,
  profile: PlayerProfile
): PlayerProfile {
  const netWorth = calculateNetWorth(state);
  const playstyle = classifyPlaystyle(state, state.run.day);
  const title = generateRunTitle(state, playstyle, netWorth, profile);
  const prestigeLevel = calculatePrestigeLevel(netWorth);

  // Calculate run stats
  const daysInvested = state.run.log.filter(
    (e) => e.text.includes("Invested") || e.text.includes("Rebalanced")
  ).length;
  const daysWorked = state.run.log.filter(
    (e) => e.text.includes("Worked") || e.text.includes("Work as")
  ).length;
  const daysHustled = state.run.log.filter((e) =>
    e.text.includes("Side hustle")
  ).length;
  const daysBuildingStartup = state.run.log.filter((e) =>
    e.text.includes("Built startup")
  ).length;

  const totalPortfolio =
    state.portfolio.indexValue +
    state.portfolio.specValue +
    state.portfolio.bondValue;
  const portfolioDistribution = {
    index:
      totalPortfolio > 0
        ? (state.portfolio.indexValue / totalPortfolio) * 100
        : 0,
    spec:
      totalPortfolio > 0
        ? (state.portfolio.specValue / totalPortfolio) * 100
        : 0,
    bond:
      totalPortfolio > 0
        ? (state.portfolio.bondValue / totalPortfolio) * 100
        : 0,
  };

  const runSummary: RunSummary = {
    date: new Date().toISOString(),
    netWorth,
    seed: state.run.seed,
    constraintId: state.run.constraint?.id || null,
    modifierId: (state as any).runModifier?.id || null,
    challengeMode: (state as any).challengeMode || null,
    burnoutCount: state.player.burnoutCount,
    finalSkills: { ...state.player.skills },
    playstyle,
    title,
    daysInvested,
    daysWorked,
    daysHustled,
    daysBuildingStartup,
    portfolioDistribution,
  };

  // Update profile
  profile.runsPlayed += 1;
  profile.bestNetWorth = Math.max(profile.bestNetWorth, netWorth);
  profile.totalNetWorth += netWorth;
  profile.prestigeLevel = Math.max(profile.prestigeLevel, prestigeLevel);

  // Update playstyle stats
  profile.playstyleStats[playstyle] += 1;

  // Update favorite constraint
  if (state.run.constraint) {
    // Simple: most used constraint becomes favorite
    const constraintCounts = profile.runHistory.reduce((acc, run) => {
      if (run.constraintId) {
        acc[run.constraintId] = (acc[run.constraintId] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);
    const mostUsed = Object.entries(constraintCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];
    profile.favoriteConstraint = mostUsed
      ? mostUsed[0]
      : state.run.constraint.id;
  }

  // Calculate perk points
  const averageNetWorth = profile.totalNetWorth / profile.runsPlayed;
  let perkPoints = 1;
  if (netWorth > averageNetWorth) {
    perkPoints += 1;
  }
  profile.perkPoints += perkPoints;

  // Add to history (keep last 50)
  profile.runHistory.push(runSummary);
  if (profile.runHistory.length > 50) {
    profile.runHistory.shift();
  }

  return profile;
}
