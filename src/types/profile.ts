export type PlaystyleType = "investor" | "grinder" | "hustler" | "builder";

export type PlayerProfile = {
  runsPlayed: number;
  bestNetWorth: number;
  longestStreak: number;
  favoriteConstraint: string | null;
  playstyleStats: {
    investor: number;
    grinder: number;
    hustler: number;
    builder: number;
  };
  unlockedPerks: string[];
  perkPoints: number;
  prestigeLevel: number;
  challengeBadges: string[];
  runHistory: RunSummary[];
  totalNetWorth: number; // For averages
};

export type RunSummary = {
  date: string;
  netWorth: number;
  seed: string;
  constraintId: string | null;
  modifierId: string | null;
  challengeMode: string | null;
  burnoutCount: number;
  finalSkills: { finance: number; sales: number; tech: number };
  playstyle: PlaystyleType;
  title: string;
  daysInvested: number;
  daysWorked: number;
  daysHustled: number;
  daysBuildingStartup: number;
  portfolioDistribution: {
    index: number;
    spec: number;
    bond: number;
  };
};

export type RunModifier = {
  id: string;
  name: string;
  description: string;
  effects: {
    salaryMultiplier?: number;
    investmentReturnMultiplier?: number;
    stressGainMultiplier?: number;
    burnoutPenaltyMultiplier?: number;
    priceMultiplier?: number;
  };
};

export type Perk = {
  id: string;
  name: string;
  description: string;
  tree: "investor" | "hustler" | "builder" | "grinder" | "survival";
  unlockRequirement?: {
    playstyleCount?: number;
    runsPlayed?: number;
    prestigeLevel?: number;
  };
  effects: {
    indexMeanBoost?: number;
    volatilityReduction?: number;
    rebalanceEnergyCost?: number;
    hustlePayoutMultiplier?: number;
    hustleStressReduction?: number;
    hustleReputationGain?: number;
    startupProgressBonus?: number;
    startupSellBonus?: number;
    startupStressReduction?: number;
    workEnergyReduction?: number;
    workStressReduction?: number;
    jobUnlockReduction?: number;
    burnoutCashLossReduction?: number;
    stressDriftReduction?: number;
    healthDecayReduction?: number;
  };
};
