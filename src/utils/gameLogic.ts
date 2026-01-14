import { SeededRNG } from './rng';
import { GameState, ActionType, Skills } from '../types/game';
import { getFlag, getModifier, getActiveEffectModifier, getEnergyCap, applyConstraintModifiers } from './constraintHelpers';
import { applyWorkJob, applyStudy, applyExercise, applyRest, calculateSideHustlePayout, applyBuildStartup } from './actionHelpers';
import { getJobById } from '../data/jobs';
import { getPerkModifier, applyPerkEffects } from './perkHelpers';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function calculateNetWorth(state: GameState): number {
  return state.player.cash + state.portfolio.indexValue + state.portfolio.specValue + state.portfolio.bondValue;
}

export function initializeGameState(seed?: string): GameState {
  const gameSeed = seed || generateSeed();
  const rng = new SeededRNG(gameSeed);
  
  // Random target event count: 2-4
  const targetEventCount = 2 + Math.floor(rng.next() * 3);
  
  return {
    run: {
      day: 1,
      maxDays: 100,
      seed: gameSeed,
      rngState: rng.getState(),
      log: [],
      isOver: false,
      actionTakenToday: false,
      constraint: null,
      eventQueue: [],
      activeEffects: [],
      targetEventCount,
      eventsTriggered: 0,
      lastEventDay: 0,
      daySkipCounter: 0,
      runModifier: null,
      challengeMode: null,
      equippedPerks: [],
      actionCounts: {
        invested: 0,
        worked: 0,
        hustled: 0,
        builtStartup: 0,
      },
      history: {
        maxNetWorth: 500,
        maxStress: 10,
        minEnergy: 100,
        totalIndexReturnPct: 0,
        totalSpecReturnPct: 0,
        totalBondReturnPct: 0,
      },
    },
    player: {
      cash: 500,
      energy: 100,
      stress: 10,
      health: 60,
      burnoutCount: 0,
      skills: {
        finance: 0,
        sales: 0,
        tech: 0,
      },
      reputation: 0,
      debt: 0,
      burnoutDaysLost: 0,
    },
    portfolio: {
      indexValue: 0,
      specValue: 0,
      bondValue: 0,
    },
    market: {
      indexReturnToday: 0,
      specReturnToday: 0,
      bondReturnToday: 0,
      lastMarketMove: {
        indexPct: 0,
        specPct: 0,
        bondPct: 0,
      },
    },
    career: {
      currentJobId: 'clerk',
      unlockedJobs: ['clerk'],
      jobStreakDays: 0,
      lastWorkedDay: 0,
    },
    startup: {
      unlocked: false,
      progress: 0,
      passiveIncomePerDay: 0,
    },
    ui: {
      activeModal: 'NONE',
      toast: null,
    },
  };
}

function generateSeed(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

export function applyAction(
  state: GameState,
  action: ActionType,
  payload?: { skill?: keyof Skills; amount?: number; allocations?: { index: number; spec: number; bond: number } }
): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } | null } {
  const newState: GameState = {
    ...state,
    run: { ...state.run, log: [...state.run.log], activeEffects: [...state.run.activeEffects] },
    player: {
      ...state.player,
      skills: { ...state.player.skills },
    },
    portfolio: { ...state.portfolio },
    market: { ...state.market },
    career: { ...state.career },
    startup: { ...state.startup },
  };
  const rng = new SeededRNG(state.run.seed);
  rng.setState(state.run.rngState);
  
  let logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } | null = null;

  switch (action) {
    case 'WORK_JOB':
      if (getFlag(newState, 'noJob')) {
        logEntry = { day: state.run.day, type: 'error', text: 'Work Job is disabled by constraint.' };
        break;
      }
      const workResult = applyWorkJob(newState, rng);
      Object.assign(newState, workResult.newState);
      logEntry = workResult.logEntry;
      break;

    case 'STUDY':
      if (payload?.skill) {
        const studyResult = applyStudy(newState, payload.skill);
        Object.assign(newState, studyResult.newState);
        logEntry = studyResult.logEntry;
      }
      break;

    case 'EXERCISE':
      const exerciseResult = applyExercise(newState);
      Object.assign(newState, exerciseResult.newState);
      logEntry = exerciseResult.logEntry;
      break;

    case 'REST':
      const restResult = applyRest(newState);
      Object.assign(newState, restResult.newState);
      logEntry = restResult.logEntry;
      break;

    case 'INVEST_INDEX':
      if (payload?.amount && payload.amount > 0 && payload.amount <= newState.player.cash) {
        newState.player.cash -= payload.amount;
        newState.portfolio.indexValue += payload.amount;
        newState.player.energy = clamp(newState.player.energy - 2, 0, 100);
        newState.player.stress = clamp(newState.player.stress + 1, 0, 100);
        logEntry = { day: state.run.day, type: 'info', text: `Invested $${payload.amount} into Index.` };
      }
      break;

    case 'INVEST_SPEC':
      if (payload?.amount && payload.amount > 0 && payload.amount <= newState.player.cash) {
        newState.player.cash -= payload.amount;
        newState.portfolio.specValue += payload.amount;
        newState.player.energy = clamp(newState.player.energy - 2, 0, 100);
        newState.player.stress = clamp(newState.player.stress + 2, 0, 100);
        logEntry = { day: state.run.day, type: 'info', text: `Invested $${payload.amount} into Spec.` };
      }
      break;

    case 'INVEST_BOND':
      if (payload?.amount && payload.amount > 0 && payload.amount <= newState.player.cash) {
        newState.player.cash -= payload.amount;
        newState.portfolio.bondValue += payload.amount;
        newState.player.energy = clamp(newState.player.energy - 2, 0, 100);
        newState.player.stress = clamp(newState.player.stress + 1, 0, 100);
        logEntry = { day: state.run.day, type: 'info', text: `Invested $${payload.amount} into Bond.` };
      }
      break;

    case 'REBALANCE':
      if (payload?.allocations) {
        const { index, spec, bond } = payload.allocations;
        if (Math.abs(index + spec + bond - 100) > 0.01) {
          logEntry = { day: state.run.day, type: 'error', text: 'Allocations must total 100%.' };
          break;
        }
        
        const totalPortfolio = newState.portfolio.indexValue + newState.portfolio.specValue + newState.portfolio.bondValue;
        const fee = totalPortfolio * 0.002;
        
        if (newState.player.cash >= fee) {
          newState.player.cash -= fee;
        } else {
          newState.portfolio.indexValue -= fee;
        }
        
        newState.portfolio.indexValue = (totalPortfolio - fee) * (index / 100);
        newState.portfolio.specValue = (totalPortfolio - fee) * (spec / 100);
        newState.portfolio.bondValue = (totalPortfolio - fee) * (bond / 100);
        
        // Apply perk: Rebalancer makes it cost 0 energy
        const rebalanceEnergyCost = applyPerkEffects(newState, 3, 'rebalanceEnergyCost');
        newState.player.energy = clamp(newState.player.energy - rebalanceEnergyCost, 0, 100);
        newState.player.stress = clamp(newState.player.stress + 1, 0, 100);
        logEntry = { day: state.run.day, type: 'info', text: `Rebalanced portfolio. Index: ${index}%, Spec: ${spec}%, Bond: ${bond}%.` };
      }
      break;

    case 'SIDE_HUSTLE':
      const hustleEnergyAdd = getModifier(newState, 'hustleEnergyAdd', 0);
      const payout = calculateSideHustlePayout(newState);
      newState.player.cash += payout;
      newState.player.energy = clamp(newState.player.energy - 10 - hustleEnergyAdd, 0, 100);
      
      let stressGain = 5;
      stressGain -= getPerkModifier(newState, 'hustleStressReduction', 0);
      newState.player.stress = clamp(newState.player.stress + stressGain, 0, 100);
      
      // Apply perk: Networker gives reputation
      const reputationGain = getPerkModifier(newState, 'hustleReputationGain', 0);
      if (reputationGain > 0) {
        newState.player.reputation = Math.min(100, newState.player.reputation + reputationGain);
      }
      logEntry = { day: state.run.day, type: 'info', text: `Side hustle. Earned $${payout}.` };
      break;

    case 'BUILD_STARTUP':
      if (!newState.startup.unlocked) {
        logEntry = { day: state.run.day, type: 'error', text: 'Startup not unlocked. Need 2 skills >= 15.' };
        break;
      }
      const startupResult = applyBuildStartup(newState);
      Object.assign(newState, startupResult.newState);
      logEntry = startupResult.logEntry;
      break;

    case 'SKIP_DAY':
      logEntry = { day: state.run.day, type: 'info', text: 'Skipped the day.' };
      break;
  }

  // Apply constraint modifiers (energy cap, etc.)
  applyConstraintModifiers(newState);
  
  newState.run.rngState = rng.getState();
  newState.run.actionTakenToday = true;
  return { newState, logEntry };
}

export function applyEndOfDay(state: GameState): GameState {
  const newState: GameState = {
    ...state,
    run: { ...state.run, log: [...state.run.log], activeEffects: [...state.run.activeEffects] },
    player: {
      ...state.player,
      skills: { ...state.player.skills },
    },
    portfolio: { ...state.portfolio },
    market: { ...state.market },
    career: { ...state.career },
    startup: { ...state.startup },
  };
  const rng = new SeededRNG(state.run.seed);
  rng.setState(state.run.rngState);

  // Process active effects and decrement
  newState.run.activeEffects = newState.run.activeEffects
    .map(effect => ({ ...effect, remainingDays: effect.remainingDays - 1 }))
    .filter(effect => effect.remainingDays > 0);

  // Startup passive income
  if (newState.startup.passiveIncomePerDay > 0) {
    newState.player.cash += newState.startup.passiveIncomePerDay;
  }

  // Debt interest
  if (newState.player.debt > 0) {
    const interest = getModifier(newState, 'debtInterestPerDay', 5);
    if (newState.player.cash >= interest) {
      newState.player.cash -= interest;
      newState.player.debt = Math.max(0, newState.player.debt - interest);
    } else {
      newState.player.debt += interest - newState.player.cash;
      newState.player.cash = 0;
    }
  }

  // Market returns with constraints, perks, and active effects
  const f = newState.player.skills.finance;
  const financeImpactMultiplier = getModifier(newState, 'financeImpactMultiplier', 1);
  let indexMeanBoost = 0.00002 * f * financeImpactMultiplier;
  let specMeanBoost = 0.00004 * f * financeImpactMultiplier;
  let specVolReduction = Math.min(0.30, 0.00010 * f * financeImpactMultiplier);
  
  // Apply perk effects
  indexMeanBoost += getPerkModifier(newState, 'indexMeanBoost', 0);
  const volatilityReduction = getPerkModifier(newState, 'volatilityReduction', 0);
  
  // Apply active effect modifiers
  const specVolReductionEffect = getActiveEffectModifier(newState, 'specVolReduction', 0);
  const indexReturnPenalty = getActiveEffectModifier(newState, 'indexReturnPenalty', 0);
  const specReturnPenalty = getActiveEffectModifier(newState, 'specReturnPenalty', 0);
  const specVolMultiplier = 1 + getActiveEffectModifier(newState, 'specVolMultiplier', 0);

  // Constraint market modifiers
  const marketVolMultiplierIndex = getModifier(newState, 'marketVolMultiplierIndex', 1);
  const marketVolMultiplierSpec = getModifier(newState, 'marketVolMultiplierSpec', 1);
  const marketMeanMultiplier = getModifier(newState, 'marketMeanMultiplier', 1);

  // Apply run modifier effects
  const runModifier = newState.run.runModifier;
  const investmentReturnMultiplier = runModifier?.effects?.investmentReturnMultiplier || 1;
  
  const indexMean = (0.0015 + indexMeanBoost) * marketMeanMultiplier;
  let indexStd = 0.006 * marketVolMultiplierIndex * (1 - volatilityReduction);
  if (runModifier?.id === 'volatile_times') {
    indexStd *= 1.5;
  }
  let indexReturn = rng.randomNormal(indexMean, indexStd) + indexReturnPenalty;
  indexReturn = clamp(indexReturn * investmentReturnMultiplier, -0.04, 0.04);

  const specMean = (0.0030 + specMeanBoost) * marketMeanMultiplier;
  let specStd = 0.020 * (1 - specVolReduction - specVolReductionEffect - volatilityReduction) * marketVolMultiplierSpec * specVolMultiplier;
  if (runModifier?.id === 'volatile_times') {
    specStd *= 1.5;
  }
  let specReturn = rng.randomNormal(specMean, specStd) + specReturnPenalty;
  specReturn = clamp(specReturn * investmentReturnMultiplier, -0.12, 0.12);

  // Bond returns
  const bondMean = 0.0004;
  const bondStd = 0.0012;
  let bondReturn = rng.randomNormal(bondMean, bondStd);
  bondReturn = clamp(bondReturn, -0.006, 0.006);

  newState.portfolio.indexValue *= (1 + indexReturn);
  newState.portfolio.specValue *= (1 + specReturn);
  newState.portfolio.bondValue *= (1 + bondReturn);
  
  newState.market.indexReturnToday = indexReturn;
  newState.market.specReturnToday = specReturn;
  newState.market.bondReturnToday = bondReturn;
  newState.market.lastMarketMove = {
    indexPct: indexReturn * 100,
    specPct: specReturn * 100,
    bondPct: bondReturn * 100,
  };

  // Update history
  const netWorth = calculateNetWorth(newState);
  newState.run.history.maxNetWorth = Math.max(newState.run.history.maxNetWorth, netWorth);
  newState.run.history.maxStress = Math.max(newState.run.history.maxStress, newState.player.stress);
  newState.run.history.minEnergy = Math.min(newState.run.history.minEnergy, newState.player.energy);
  newState.run.history.totalIndexReturnPct += indexReturn * 100;
  newState.run.history.totalSpecReturnPct += specReturn * 100;
  newState.run.history.totalBondReturnPct += bondReturn * 100;

  // Burnout check with constraint modifier
  if (newState.player.stress >= 80) {
    const base = 0.20 + getModifier(newState, 'burnoutBaseAdd', 0);
    const stressFactor = (newState.player.stress - 80) * 0.015;
    const healthFactor = -(newState.player.health - 50) * 0.002;
    const burnoutBaseAddEffect = getActiveEffectModifier(newState, 'burnoutBaseAdd', 0);
    const chance = clamp(base + stressFactor + healthFactor + burnoutBaseAddEffect, 0.05, 0.80);

    if (rng.next() < chance) {
      newState.player.burnoutCount += 1;
      let loss = Math.min(newState.player.cash, 100);
      
      // Apply run modifier: High Stakes doubles burnout penalty
      const burnoutMultiplier = newState.run.runModifier?.effects?.burnoutPenaltyMultiplier || 1;
      loss = Math.floor(loss * burnoutMultiplier);
      
      // Apply perk: Resilient reduces burnout loss
      const lossReduction = getPerkModifier(newState, 'burnoutCashLossReduction', 0);
      loss = Math.floor(loss * (1 - lossReduction));
      
      newState.player.cash -= loss;
      newState.player.energy = Math.max(newState.player.energy, 25);
      newState.player.stress = clamp(newState.player.stress - 25, 0, 100);
      newState.run.log.push({
        day: newState.run.day,
        type: 'error',
        text: `Burnout. Lost $${loss}. Stress -25.`,
      });
    }
  }

  // Passive drift with constraints, perks, and balance adjustments
  let stressDrift = 1;
  stressDrift += getModifier(newState, 'stressDriftAdd', 0);
  stressDrift += getActiveEffectModifier(newState, 'stressDriftAdd', 0);
  stressDrift -= getPerkModifier(newState, 'stressDriftReduction', 0);
  
  // After Day 40, stress drift becomes +2
  if (newState.run.day > 40) {
    stressDrift = 2;
    stressDrift += getModifier(newState, 'stressDriftAdd', 0);
    stressDrift += getActiveEffectModifier(newState, 'stressDriftAdd', 0);
    stressDrift -= getPerkModifier(newState, 'stressDriftReduction', 0);
  }
  
  // Apply run modifier stress multiplier
  const runModifierStressMultiplier = newState.run.runModifier?.effects?.stressGainMultiplier || 1;
  const stressGainMultiplier = getModifier(newState, 'stressGainMultiplier', 1) * runModifierStressMultiplier;
  newState.player.stress = clamp(newState.player.stress + stressDrift * stressGainMultiplier, 0, 100);
  newState.player.energy = clamp(newState.player.energy + 4, 0, 100); // +4 energy per day
  
  // Health decay
  let healthDecay = 0.1;
  if (getFlag(newState, 'healthDecayIfNoExercise')) {
    // Check if exercised today (simplified: check if health increased significantly)
    // For MMP, we'll track this differently - if no exercise action taken, decay more
    healthDecay = 0.5;
  }
  
  // Apply perk: Healthy removes health decay
  const healthDecayReduction = getPerkModifier(newState, 'healthDecayReduction', 0);
  healthDecay = Math.max(0, healthDecay - healthDecayReduction);
  
  newState.player.health = clamp(newState.player.health - healthDecay, 0, 100);

  // Clamp cash
  newState.player.cash = Math.max(0, newState.player.cash);
  
  // Apply energy cap
  applyConstraintModifiers(newState);

  // Handle day skip counter
  if (newState.run.daySkipCounter > 0) {
    newState.run.daySkipCounter -= 1;
    // Apply passive effects during skipped days
    // (already applied above)
  }

  // Event trigger check (simplified - will be handled in reducer/UI)
  // Events are triggered before end of day, so we just track here

  // Increment day
  newState.run.day += 1;
  if (newState.run.day > newState.run.maxDays) {
    newState.run.isOver = true;
  }

  // Reset action flag for the new day
  newState.run.actionTakenToday = false;

  newState.run.rngState = rng.getState();
  return newState;
}

export function canPerformAction(state: GameState, action: ActionType): boolean {
  // Rest and Skip can always be performed
  if (action === 'REST' || action === 'SKIP_DAY') {
    return true;
  }

  // Rebalance doesn't require energy check (handled separately)
  if (action === 'REBALANCE') {
    return true;
  }

  // Check energy requirements
  const energyCosts: Record<ActionType, number> = {
    WORK_JOB: 8, // Uses job.energyCost (8-11 range)
    STUDY: 6,
    EXERCISE: 5,
    REST: 0,
    INVEST_INDEX: 2,
    INVEST_SPEC: 2,
    INVEST_BOND: 2,
    REBALANCE: 3,
    SIDE_HUSTLE: 10,
    BUILD_STARTUP: 12,
    SKIP_DAY: 0,
  };

  // For WORK_JOB, check the actual job's energy cost
  if (action === 'WORK_JOB') {
    const job = getJobById(state.career.currentJobId);
    if (job) {
      return state.player.energy >= job.energyCost;
    }
    return state.player.energy >= 8; // Fallback
  }

  return state.player.energy >= (energyCosts[action] || 0);
}

