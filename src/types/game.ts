export type LogEntry = {
  day: number;
  type: "info" | "warn" | "error";
  text: string;
};

export type Skills = {
  finance: number;
  sales: number;
  tech: number;
};

export type Constraint = {
  id: string;
  name: string;
  description: string;
  flags: Record<string, boolean>;
  modifiers: Record<string, number>;
};

export type ActiveEffect = {
  id: string;
  name: string;
  remainingDays: number;
  modifiers: Record<string, number>;
};

export type GameState = {
  run: {
    day: number;
    maxDays: number;
    seed: string;
    rngState: number;
    log: LogEntry[];
    isOver: boolean;
    actionTakenToday: boolean;
    constraint: Constraint | null;
    runModifier: any | null; // RunModifier type
    challengeMode: string | null;
    eventQueue: any[];
    activeEffects: ActiveEffect[];
    targetEventCount: number;
    eventsTriggered: number;
    lastEventDay: number;
    daySkipCounter: number;
    equippedPerks: string[]; // Array of perk IDs
    actionCounts: {
      invested: number;
      worked: number;
      hustled: number;
      builtStartup: number;
    };
    history: {
      maxNetWorth: number;
      maxStress: number;
      minEnergy: number;
      totalIndexReturnPct: number;
      totalSpecReturnPct: number;
      totalBondReturnPct: number;
    };
  };
  player: {
    cash: number;
    energy: number;
    stress: number;
    health: number;
    burnoutCount: number;
    skills: Skills;
    reputation: number;
    debt: number;
    burnoutDaysLost: number;
  };
  portfolio: {
    indexValue: number;
    specValue: number;
    bondValue: number;
  };
  market: {
    indexReturnToday: number;
    specReturnToday: number;
    bondReturnToday: number;
    lastMarketMove: {
      indexPct: number;
      specPct: number;
      bondPct: number;
    };
  };
  career: {
    currentJobId: string;
    unlockedJobs: string[];
    jobStreakDays: number;
    lastWorkedDay: number;
  };
  startup: {
    unlocked: boolean;
    progress: number;
    passiveIncomePerDay: number;
  };
  ui: {
    activeModal:
      | "STUDY"
      | "INVEST"
      | "EVENT"
      | "JOB_SELECT"
      | "REBALANCE"
      | "STARTUP"
      | "NONE";
    toast: string | null;
  };
};

export type ActionType =
  | "WORK_JOB"
  | "STUDY"
  | "EXERCISE"
  | "REST"
  | "INVEST_INDEX"
  | "INVEST_SPEC"
  | "INVEST_BOND"
  | "REBALANCE"
  | "SIDE_HUSTLE"
  | "BUILD_STARTUP"
  | "SKIP_DAY";

export type GameAction =
  | { type: "START_NEW_RUN"; seed?: string; challengeMode?: string }
  | { type: "PICK_CONSTRAINT"; constraintId: string }
  | { type: "PICK_MODIFIER"; modifierId: string }
  | { type: "EQUIP_PERKS"; perkIds: string[] }
  | {
      type: "PERFORM_ACTION";
      action: ActionType;
      payload?: {
        skill?: keyof Skills;
        amount?: number;
        allocations?: { index: number; spec: number; bond: number };
      };
    }
  | { type: "END_DAY" }
  | { type: "TRIGGER_EVENT"; eventId: string }
  | { type: "RESOLVE_EVENT_CHOICE"; choiceId: string }
  | { type: "CHANGE_JOB"; jobId: string }
  | { type: "STARTUP_SELL" }
  | { type: "STARTUP_KEEP" }
  | { type: "TOAST"; message: string }
  | { type: "CLEAR_TOAST" }
  | { type: "RESET" };

export type BestScore = {
  bestNetWorth: number;
  bestSeed: string;
  date: string;
};
