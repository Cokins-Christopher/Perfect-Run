import { GameState } from '../types/game';
import { SeededRNG } from '../utils/rng';
import { getPerkModifier } from '../utils/perkHelpers';

export type JobDefinition = {
  id: string;
  name: string;
  description: string;
  requirements: {
    finance?: number;
    sales?: number;
    tech?: number;
    reputation?: number;
  };
  payout: {
    type: 'flat' | 'variable';
    flatAmount?: number;
    variableFormula?: string;
  };
  energyCost: number;
  stressGain: number;
  sideEffects?: (state: GameState, rng: SeededRNG) => GameState;
  unlockMessage: string;
};

export const jobs: JobDefinition[] = [
  {
    id: 'clerk',
    name: 'Clerk',
    description: 'Basic office work. Low pay, low stress.',
    requirements: {},
    payout: { type: 'flat', flatAmount: 80 },
    energyCost: 8,
    stressGain: 3,
    unlockMessage: 'Clerk job is always available.',
  },
  {
    id: 'analyst',
    name: 'Analyst',
    description: 'Financial analysis role. Requires Finance skill.',
    requirements: { finance: 10 },
    payout: { type: 'flat', flatAmount: 130 },
    energyCost: 10,
    stressGain: 5,
    sideEffects: (state, rng) => {
      state.player.reputation = Math.min(100, state.player.reputation + 1);
      return state;
    },
    unlockMessage: 'Unlocked: Analyst - Finance skill reached 10!',
  },
  {
    id: 'sales_rep',
    name: 'Sales Rep',
    description: 'Commission-based sales. Variable pay based on Sales skill.',
    requirements: { sales: 10 },
    payout: {
      type: 'variable',
      variableFormula: '70 + (rng * sales * 6)',
    },
    energyCost: 10,
    stressGain: 4,
    sideEffects: (state, rng) => {
      const commission = 70 + rng.next() * state.player.skills.sales * 6;
      if (commission > 150) {
        state.player.reputation = Math.min(100, state.player.reputation + 2);
      }
      return state;
    },
    unlockMessage: 'Unlocked: Sales Rep - Sales skill reached 10!',
  },
  {
    id: 'developer',
    name: 'Developer',
    description: 'Software development. High pay, moderate stress.',
    requirements: { tech: 10 },
    payout: { type: 'flat', flatAmount: 150 },
    energyCost: 9,
    stressGain: 3,
    unlockMessage: 'Unlocked: Developer - Tech skill reached 10!',
  },
  {
    id: 'consultant',
    name: 'Consultant',
    description: 'High-level consulting. Requires Finance and Sales skills.',
    requirements: { finance: 15, sales: 10 },
    payout: { type: 'flat', flatAmount: 190 },
    energyCost: 11,
    stressGain: 6,
    sideEffects: (state, rng) => {
      state.player.reputation = Math.min(100, state.player.reputation + 2);
      return state;
    },
    unlockMessage: 'Unlocked: Consultant - Finance 15 and Sales 10!',
  },
  {
    id: 'quant_intern',
    name: 'Quant Intern',
    description: 'Quantitative finance. Requires Finance and Tech skills.',
    requirements: { finance: 12, tech: 12 },
    payout: { type: 'flat', flatAmount: 175 },
    energyCost: 10,
    stressGain: 5,
    sideEffects: (state, rng) => {
      // Spec volatility reduced slightly on days you work
      const effect = state.run.activeEffects.find(e => e.id === 'quant_work');
      if (!effect) {
        state.run.activeEffects.push({
          id: 'quant_work',
          name: 'Quant Work',
          remainingDays: 1,
          modifiers: { specVolReduction: 0.05 },
        });
      }
      return state;
    },
    unlockMessage: 'Unlocked: Quant Intern - Finance 12 and Tech 12!',
  },
];

export function getJobById(id: string): JobDefinition | undefined {
  return jobs.find(job => job.id === id);
}

export function checkJobRequirements(state: GameState, job: JobDefinition): boolean {
  const req = job.requirements;
  
  // Apply perk: Climber reduces job unlock requirements by 2
  const unlockReduction = getPerkModifier(state, 'jobUnlockReduction', 0);
  
  if (req.finance !== undefined && state.player.skills.finance < (req.finance - unlockReduction)) return false;
  if (req.sales !== undefined && state.player.skills.sales < (req.sales - unlockReduction)) return false;
  if (req.tech !== undefined && state.player.skills.tech < (req.tech - unlockReduction)) return false;
  if (req.reputation !== undefined && state.player.reputation < req.reputation) return false;
  return true;
}

export function getUnlockedJobs(state: GameState): string[] {
  return jobs
    .filter(job => checkJobRequirements(state, job))
    .map(job => job.id);
}

