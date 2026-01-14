import { GameState } from '../types/game';
import { SeededRNG } from '../utils/rng';
import { clamp } from '../utils/gameLogic';

export type EventChoice = {
  id: string;
  label: string;
  effect: (state: GameState, rng: SeededRNG) => GameState;
  outcomeText?: (state: GameState) => string;
};

export type EventDefinition = {
  id: string;
  title: string;
  description: string | ((state: GameState) => string);
  eligibility: (state: GameState) => boolean;
  choices: EventChoice[];
};

export const events: EventDefinition[] = [
  {
    id: 'market_crash',
    title: 'Market Crash',
    description: 'The markets are tumbling. What do you do?',
    eligibility: (state) => state.run.day > 10,
    choices: [
      {
        id: 'hold',
        label: 'Hold',
        effect: (state, rng) => {
          state.player.stress = clamp(state.player.stress + 3, 0, 100);
          // Next day spec gets extra -2%
          state.run.activeEffects.push({
            id: 'market_crash_hold',
            name: 'Market Crash Hold',
            remainingDays: 1,
            modifiers: { specReturnPenalty: -0.02 },
          });
          return state;
        },
        outcomeText: () => 'You held through the crash. Stress +3.',
      },
      {
        id: 'buy_dip',
        label: 'Buy the Dip',
        effect: (state, rng) => {
          const investAmount = Math.floor(state.player.cash * 0.3);
          if (investAmount > 0) {
            state.player.cash -= investAmount;
            state.portfolio.indexValue += investAmount;
            // Risk: chance index drops more tomorrow
            if (rng.next() < 0.4) {
              state.run.activeEffects.push({
                id: 'market_crash_buy',
                name: 'Market Crash Buy',
                remainingDays: 1,
                modifiers: { indexReturnPenalty: -0.03 },
              });
            }
          }
          return state;
        },
        outcomeText: () => 'You bought the dip. Invested 30% of cash into Index.',
      },
      {
        id: 'hedge',
        label: 'Hedge (Finance >= 12)',
        effect: (state, rng) => {
          if (state.player.cash >= 75) {
            state.player.cash -= 75;
            state.run.activeEffects.push({
              id: 'market_crash_hedge',
              name: 'Market Crash Hedge',
              remainingDays: 5,
              modifiers: { specVolReduction: 0.4 },
            });
          }
          return state;
        },
        outcomeText: () => 'You hedged your position. Spec volatility reduced 40% for 5 days.',
      },
    ],
  },
  {
    id: 'laptop_breaks',
    title: 'Laptop Breaks',
    description: 'Your laptop just died. How do you handle it?',
    eligibility: () => true,
    choices: [
      {
        id: 'pay_fix',
        label: 'Pay $500 to Fix',
        effect: (state, rng) => {
          const cost = Math.min(500, state.player.cash);
          state.player.cash -= cost;
          return state;
        },
        outcomeText: () => 'You paid to fix your laptop.',
      },
      {
        id: 'lose_days',
        label: 'Lose 2 Days',
        effect: (state, rng) => {
          state.run.daySkipCounter = 2;
          state.player.stress = clamp(state.player.stress + 10, 0, 100);
          return state;
        },
        outcomeText: () => 'You lost 2 days dealing with the laptop. Stress +10.',
      },
    ],
  },
  {
    id: 'unexpected_bonus',
    title: 'Unexpected Bonus',
    description: 'You received an unexpected bonus!',
    eligibility: (state) => state.player.reputation >= 10 || (state.run.day - state.career.lastWorkedDay <= 10 && state.career.jobStreakDays >= 5),
    choices: [
      {
        id: 'accept',
        label: 'Accept Bonus',
        effect: (state, rng) => {
          const bonus = 200 + Math.floor(rng.next() * 400);
          state.player.cash += bonus;
          return state;
        },
        outcomeText: (state) => `You received a bonus of $${state.player.cash > 0 ? '200-600' : ''}!`,
      },
    ],
  },
  {
    id: 'friend_partnership',
    title: 'Friend Wants Partnership',
    description: 'A friend wants to partner on a side project.',
    eligibility: () => true,
    choices: [
      {
        id: 'decline',
        label: 'Decline',
        effect: (state, rng) => {
          state.player.reputation = Math.max(0, state.player.reputation - 2);
          state.player.stress = clamp(state.player.stress - 1, 0, 100);
          return state;
        },
        outcomeText: () => 'You declined. Reputation -2, Stress -1.',
      },
      {
        id: 'accept',
        label: 'Accept',
        effect: (state, rng) => {
          state.run.activeEffects.push({
            id: 'partner_hustle',
            name: 'Partner Hustle',
            remainingDays: 999, // Lasts rest of run
            modifiers: { hustleMultiplier: 1.1 },
          });
          state.run.constraint = state.run.constraint || {
            id: '',
            name: '',
            description: '',
            flags: {},
            modifiers: {},
          };
          state.run.constraint.modifiers.stressDriftAdd = (state.run.constraint.modifiers.stressDriftAdd || 0) + 1;
          return state;
        },
        outcomeText: () => 'You accepted. Hustle payout +10%, but stress drift +1/day.',
      },
    ],
  },
  {
    id: 'health_scare',
    title: 'Health Scare',
    description: 'You\'re feeling unwell. What do you do?',
    eligibility: (state) => state.player.health < 50 || state.player.stress > 70,
    choices: [
      {
        id: 'rest',
        label: 'Rest 3 Days',
        effect: (state, rng) => {
          state.run.daySkipCounter = 3;
          // Auto rest with reduced benefit
          for (let i = 0; i < 3; i++) {
            state.player.energy = clamp(state.player.energy + 12, 0, 100);
            state.player.stress = clamp(state.player.stress - 2, 0, 100);
          }
          return state;
        },
        outcomeText: () => 'You rested for 3 days.',
      },
      {
        id: 'ignore',
        label: 'Ignore',
        effect: (state, rng) => {
          state.player.cash += 150;
          state.run.activeEffects.push({
            id: 'health_scare_ignore',
            name: 'Health Scare Ignored',
            remainingDays: 10,
            modifiers: { burnoutBaseAdd: 0.15 },
          });
          return state;
        },
        outcomeText: () => 'You ignored it. Gained $150, but burnout chance +15% for 10 days.',
      },
    ],
  },
  {
    id: 'networking_event',
    title: 'Networking Event',
    description: 'A networking event is happening tonight.',
    eligibility: () => true,
    choices: [
      {
        id: 'attend',
        label: 'Attend',
        effect: (state, rng) => {
          state.player.energy = clamp(state.player.energy - 10, 0, 100);
          state.player.stress = clamp(state.player.stress + 2, 0, 100);
          state.player.reputation = Math.min(100, state.player.reputation + 8);
          return state;
        },
        outcomeText: () => 'You attended. Energy -10, Stress +2, Reputation +8.',
      },
      {
        id: 'skip',
        label: 'Skip',
        effect: (state, rng) => {
          state.player.stress = clamp(state.player.stress - 2, 0, 100);
          if (state.player.skills.sales >= 10) {
            state.player.cash += 100;
          }
          return state;
        },
        outcomeText: (state) => state.player.skills.sales >= 10
          ? 'You skipped. Stress -2, Cash +100 (Sales skill bonus).'
          : 'You skipped. Stress -2.',
      },
    ],
  },
  {
    id: 'exam_week',
    title: 'Exam Week',
    description: 'It\'s exam week. Time to study hard!',
    eligibility: (state) => state.run.day >= 20 && state.run.day <= 80,
    choices: [
      {
        id: 'study_hard',
        label: 'Study Hard',
        effect: (state, rng) => {
          state.run.activeEffects.push({
            id: 'exam_week',
            name: 'Exam Week',
            remainingDays: 5,
            modifiers: { studyBonus: 1, stressDriftAdd: 1 },
          });
          return state;
        },
        outcomeText: () => 'Exam week active! Study gains +1 skill for 5 days, but stress drift +1/day.',
      },
    ],
  },
  {
    id: 'side_gig_client',
    title: 'Side Gig Client',
    description: 'A potential client reached out for a side project.',
    eligibility: (state) => state.player.skills.sales >= 8 || state.player.skills.tech >= 8,
    choices: [
      {
        id: 'take',
        label: 'Take It',
        effect: (state, rng) => {
          state.player.cash += 300;
          state.player.energy = clamp(state.player.energy - 20, 0, 100);
          state.player.stress = clamp(state.player.stress + 8, 0, 100);
          return state;
        },
        outcomeText: () => 'You took the project. Cash +300, Energy -20, Stress +8.',
      },
      {
        id: 'negotiate',
        label: 'Negotiate (Sales >= 12)',
        effect: (state, rng) => {
          if (state.player.skills.sales >= 12) {
            state.player.cash += 450;
            state.player.energy = clamp(state.player.energy - 22, 0, 100);
            state.player.stress = clamp(state.player.stress + 10, 0, 100);
          } else {
            // Fallback to take if can't negotiate
            state.player.cash += 300;
            state.player.energy = clamp(state.player.energy - 20, 0, 100);
            state.player.stress = clamp(state.player.stress + 8, 0, 100);
          }
          return state;
        },
        outcomeText: (state) => state.player.skills.sales >= 12
          ? 'You negotiated. Cash +450, Energy -22, Stress +10.'
          : 'You took the project. Cash +300, Energy -20, Stress +8.',
      },
    ],
  },
  {
    id: 'scam_risk',
    title: 'Scam / Fraud Risk',
    description: 'You received a suspicious email. Could be a scam.',
    eligibility: () => true,
    choices: [
      {
        id: 'ignore',
        label: 'Ignore',
        effect: (state, rng) => {
          // Set flag for potential loss later
          state.run.activeEffects.push({
            id: 'scam_risk',
            name: 'Scam Risk',
            remainingDays: 10,
            modifiers: { scamRisk: 1 },
          });
          return state;
        },
        outcomeText: () => 'You ignored it. Risk of loss in next 10 days.',
      },
      {
        id: 'secure',
        label: 'Pay $100 to Secure',
        effect: (state, rng) => {
          if (state.player.cash >= 100) {
            state.player.cash -= 100;
          }
          return state;
        },
        outcomeText: () => 'You secured your accounts. Paid $100.',
      },
    ],
  },
  {
    id: 'market_tip',
    title: 'Market Tip',
    description: 'You received a hot market tip from a friend.',
    eligibility: (state) => state.player.skills.finance >= 10,
    choices: [
      {
        id: 'follow',
        label: 'Follow Tip',
        effect: (state, rng) => {
          const investAmount = Math.floor(state.player.cash * 0.4);
          if (investAmount > 0) {
            state.player.cash -= investAmount;
            state.portfolio.specValue += investAmount;
            // High variance next day
            state.run.activeEffects.push({
              id: 'market_tip',
              name: 'Market Tip',
              remainingDays: 1,
              modifiers: { specVolMultiplier: 1.5 },
            });
          }
          return state;
        },
        outcomeText: () => 'You followed the tip. Moved 40% cash into Spec with high variance.',
      },
      {
        id: 'stay_disciplined',
        label: 'Stay Disciplined',
        effect: (state, rng) => {
          state.player.stress = clamp(state.player.stress - 2, 0, 100);
          state.player.health = clamp(state.player.health + 1, 0, 100);
          return state;
        },
        outcomeText: () => 'You stayed disciplined. Stress -2, Health +1.',
      },
    ],
  },
];

export function getEligibleEvents(state: GameState): EventDefinition[] {
  return events.filter(event => event.eligibility(state));
}

export function getRandomEvent(state: GameState, rng: SeededRNG): EventDefinition | null {
  const eligible = getEligibleEvents(state);
  if (eligible.length === 0) return null;
  return eligible[Math.floor(rng.next() * eligible.length)];
}

