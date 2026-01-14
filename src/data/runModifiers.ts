import { RunModifier } from '../types/profile';

export const runModifiers: RunModifier[] = [
  {
    id: 'fast_economy',
    name: 'Fast Economy',
    description: 'All pay and prices +30%',
    effects: {
      salaryMultiplier: 1.3,
      priceMultiplier: 1.3,
    },
  },
  {
    id: 'thin_margins',
    name: 'Thin Margins',
    description: 'Investment returns halved',
    effects: {
      investmentReturnMultiplier: 0.5,
    },
  },
  {
    id: 'high_stakes',
    name: 'High Stakes',
    description: 'Burnout penalties doubled, returns boosted',
    effects: {
      burnoutPenaltyMultiplier: 2.0,
      investmentReturnMultiplier: 1.2,
    },
  },
  {
    id: 'soft_life',
    name: 'Soft Life',
    description: 'Stress gains -30%, but income -20%',
    effects: {
      stressGainMultiplier: 0.7,
      salaryMultiplier: 0.8,
    },
  },
  {
    id: 'volatile_times',
    name: 'Volatile Times',
    description: 'Market volatility +50%',
    effects: {
      // Handled in market calculation
    },
  },
  {
    id: 'bull_market',
    name: 'Bull Market',
    description: 'All investment returns +25%',
    effects: {
      investmentReturnMultiplier: 1.25,
    },
  },
  {
    id: 'bear_market',
    name: 'Bear Market',
    description: 'All investment returns -25%',
    effects: {
      investmentReturnMultiplier: 0.75,
    },
  },
  {
    id: 'hustle_culture',
    name: 'Hustle Culture',
    description: 'Side hustle payout +40%, stress +20%',
    effects: {
      // Handled in side hustle calculation
    },
  },
];

export function getRandomModifier(): RunModifier {
  return runModifiers[Math.floor(Math.random() * runModifiers.length)];
}

