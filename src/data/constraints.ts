import { GameState } from '../types/game';

export type ConstraintDefinition = {
  id: string;
  name: string;
  description: string;
  apply: (state: GameState) => GameState;
};

export const constraints: ConstraintDefinition[] = [
  {
    id: 'no_job',
    name: 'No Job',
    description: 'Work Job action disabled. Side Hustle payout +30%. Stress drift +1/day.',
    apply: (state) => {
      state.run.constraint = {
        id: 'no_job',
        name: 'No Job',
        description: 'Work Job action disabled. Side Hustle payout +30%. Stress drift +1/day.',
        flags: { noJob: true },
        modifiers: { hustleMultiplier: 1.3, stressDriftAdd: 1 },
      };
      return state;
    },
  },
  {
    id: 'low_energy_cap',
    name: 'Low Energy Cap',
    description: 'Energy max = 80. Stress increases 20% slower.',
    apply: (state) => {
      state.run.constraint = {
        id: 'low_energy_cap',
        name: 'Low Energy Cap',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { energyCap: 80, stressGainMultiplier: 0.8 },
      };
      return state;
    },
  },
  {
    id: 'debt_start',
    name: 'Debt Start',
    description: 'Start with $0 cash and $2000 debt. Pay $5/day interest until debt is paid.',
    apply: (state) => {
      state.player.cash = 0;
      state.player.debt = 2000;
      state.run.constraint = {
        id: 'debt_start',
        name: 'Debt Start',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { debtInterestPerDay: 5 },
      };
      return state;
    },
  },
  {
    id: 'volatile_markets',
    name: 'Volatile Markets',
    description: 'Index volatility +40%, Spec volatility +60%. Slightly higher returns.',
    apply: (state) => {
      state.run.constraint = {
        id: 'volatile_markets',
        name: 'Volatile Markets',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: {
          marketVolMultiplierIndex: 1.4,
          marketVolMultiplierSpec: 1.6,
          marketMeanMultiplier: 1.1,
        },
      };
      return state;
    },
  },
  {
    id: 'safe_markets',
    name: 'Safe Markets',
    description: 'Volatility cut in half. Mean returns reduced.',
    apply: (state) => {
      state.run.constraint = {
        id: 'safe_markets',
        name: 'Safe Markets',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: {
          marketVolMultiplierIndex: 0.5,
          marketVolMultiplierSpec: 0.5,
          marketMeanMultiplier: 0.85,
        },
      };
      return state;
    },
  },
  {
    id: 'burnout_prone',
    name: 'Burnout Prone',
    description: 'Burnout base chance +10%. Exercise reduces stress more.',
    apply: (state) => {
      state.run.constraint = {
        id: 'burnout_prone',
        name: 'Burnout Prone',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { burnoutBaseAdd: 0.10, exerciseStressReductionAdd: 2 },
      };
      return state;
    },
  },
  {
    id: 'scholarship_kid',
    name: 'Scholarship Kid',
    description: 'Start with $2000 cash. Work Job pays -20%.',
    apply: (state) => {
      state.player.cash = 2000;
      state.run.constraint = {
        id: 'scholarship_kid',
        name: 'Scholarship Kid',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { salaryMultiplier: 0.8 },
      };
      return state;
    },
  },
  {
    id: 'hustler',
    name: 'Hustler',
    description: 'Side Hustle uses max(Sales, Tech) * 12. Energy cost +2.',
    apply: (state) => {
      state.run.constraint = {
        id: 'hustler',
        name: 'Hustler',
        description: state.run.constraint?.description || '',
        flags: { hustleUsesMaxSkill: true },
        modifiers: { hustleEnergyAdd: 2 },
      };
      return state;
    },
  },
  {
    id: 'health_focus',
    name: 'Health Focus',
    description: 'Exercise gains +4 health. Health decays 0.5/day if you don\'t exercise.',
    apply: (state) => {
      state.run.constraint = {
        id: 'health_focus',
        name: 'Health Focus',
        description: state.run.constraint?.description || '',
        flags: { healthDecayIfNoExercise: true },
        modifiers: { exerciseHealthAdd: 2 },
      };
      return state;
    },
  },
  {
    id: 'investor_mindset',
    name: 'Investor Mindset',
    description: 'Finance skill affects investments twice as strongly. Study costs +2 stress.',
    apply: (state) => {
      state.run.constraint = {
        id: 'investor_mindset',
        name: 'Investor Mindset',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { financeImpactMultiplier: 2, studyStressAdd: 2 },
      };
      return state;
    },
  },
  {
    id: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Sales skill grows faster (+2 per Study). Stress drift +2/day.',
    apply: (state) => {
      state.run.constraint = {
        id: 'social_butterfly',
        name: 'Social Butterfly',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { salesStudyGain: 2, stressDriftAdd: 1 },
      };
      return state;
    },
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Start with $500 cash. Rest gives +25 energy (instead of 12).',
    apply: (state) => {
      state.player.cash = 500;
      state.run.constraint = {
        id: 'minimalist',
        name: 'Minimalist',
        description: state.run.constraint?.description || '',
        flags: {},
        modifiers: { restEnergyAdd: 13 },
      };
      return state;
    },
  },
];

export function getRandomConstraints(count: number = 3): ConstraintDefinition[] {
  const shuffled = [...constraints].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, constraints.length));
}

