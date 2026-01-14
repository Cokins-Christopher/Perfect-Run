import { GameState, ActionType, Skills } from '../types/game';
import { SeededRNG } from './rng';
import { clamp } from './gameLogic';
import { getJobById } from '../data/jobs';
import { getModifier, getFlag, getActiveEffectModifier, getEnergyCap } from './constraintHelpers';
import { getPerkModifier, applyPerkEffects } from './perkHelpers';

export function calculateWorkPayout(state: GameState, rng: SeededRNG): number {
  const job = getJobById(state.career.currentJobId);
  if (!job) return 80; // Fallback

  const salaryMultiplier = getModifier(state, 'salaryMultiplier', 1);
  
  if (job.payout.type === 'flat' && job.payout.flatAmount) {
    return Math.floor(job.payout.flatAmount * salaryMultiplier);
  } else if (job.payout.type === 'variable') {
    // Sales rep formula: 70 + (rng * sales * 6)
    const base = 70;
    const variable = rng.next() * state.player.skills.sales * 6;
    return Math.floor((base + variable) * salaryMultiplier);
  }
  
  return 80;
}

export function calculateSideHustlePayout(state: GameState): number {
  let hustleMultiplier = getModifier(state, 'hustleMultiplier', 1);
  const hustleUsesMaxSkill = getFlag(state, 'hustleUsesMaxSkill');
  
  // Apply perk multiplier
  const perkMultiplier = getPerkModifier(state, 'hustlePayoutMultiplier', 1);
  hustleMultiplier *= perkMultiplier;
  
  // Apply run modifier
  if (state.run.runModifier?.id === 'hustle_culture') {
    hustleMultiplier *= 1.4;
  }
  
  const base = 40;
  let bonus: number;
  
  if (hustleUsesMaxSkill) {
    bonus = 12 * Math.max(state.player.skills.sales, state.player.skills.tech);
  } else {
    bonus = 5 * (state.player.skills.sales + state.player.skills.tech);
  }
  
  // Diminishing returns if skills > 20
  if (state.player.skills.sales + state.player.skills.tech > 20) {
    bonus *= 0.8;
  }
  
  const payout = Math.min(350, base + bonus);
  return Math.floor(payout * hustleMultiplier);
}

export function calculateStudyGain(state: GameState, skill: keyof Skills): number {
  const studyBonus = getActiveEffectModifier(state, 'studyBonus', 0);
  let gain = 1 + studyBonus;
  
  // Social Butterfly constraint
  if (skill === 'sales') {
    gain += getModifier(state, 'salesStudyGain', 0);
  }
  
  return gain;
}

export function applyWorkJob(state: GameState, rng: SeededRNG): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } } {
  const job = getJobById(state.career.currentJobId);
  if (!job) {
    // Fallback
    let energyCost = 8;
    let stressGain = 3;
    
    // Apply perk effects
    energyCost -= getPerkModifier(state, 'workEnergyReduction', 0);
    stressGain -= getPerkModifier(state, 'workStressReduction', 0);
    
    // Apply run modifier
    const salaryMultiplier = state.run.runModifier?.effects?.salaryMultiplier || 1;
    const payout = Math.floor(80 * salaryMultiplier);
    
    state.player.cash += payout;
    state.player.energy = clamp(state.player.energy - energyCost, 0, 100);
    state.player.stress = clamp(state.player.stress + stressGain, 0, 100);
    return {
      newState: state,
      logEntry: { day: state.run.day, type: 'info', text: `Worked job. Earned $${payout}.` },
    };
  }

  let payout = calculateWorkPayout(state, rng);
  let energyCost = job.energyCost;
  let stressGain = job.stressGain;
  
  // Apply perk effects
  energyCost -= getPerkModifier(state, 'workEnergyReduction', 0);
  stressGain -= getPerkModifier(state, 'workStressReduction', 0);
  
  // Apply run modifier salary multiplier
  const salaryMultiplier = state.run.runModifier?.effects?.salaryMultiplier || 1;
  payout = Math.floor(payout * salaryMultiplier);
  
  state.player.cash += payout;
  state.player.energy = clamp(state.player.energy - energyCost, 0, 100);
  state.player.stress = clamp(state.player.stress + stressGain, 0, 100);
  
  // Apply side effects
  if (job.sideEffects) {
    state = job.sideEffects(state, rng);
  }
  
  // Update career stats
  if (state.career.lastWorkedDay === state.run.day - 1 || state.career.lastWorkedDay === 0) {
    state.career.jobStreakDays += 1;
  } else {
    state.career.jobStreakDays = 1;
  }
  state.career.lastWorkedDay = state.run.day;

  return {
    newState: state,
    logEntry: { day: state.run.day, type: 'info', text: `Worked as ${job.name}. Earned $${payout}.` },
  };
}

export function applyStudy(state: GameState, skill: keyof Skills): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } } {
  const gain = calculateStudyGain(state, skill);
  const studyStressAdd = getModifier(state, 'studyStressAdd', 0);
  
  // If stress > 70, still gain +1 but add extra stress
  const actualGain = state.player.stress > 70 ? 1 : gain;
  const extraStress = state.player.stress > 70 ? 1 : 0;
  
  state.player.skills[skill] += actualGain;
  state.player.energy = clamp(state.player.energy - 6, 0, 100);
  state.player.stress = clamp(state.player.stress + 2 + studyStressAdd + extraStress, 0, 100);
  
  const skillName = skill.charAt(0).toUpperCase() + skill.slice(1);
  return {
    newState: state,
    logEntry: { day: state.run.day, type: 'info', text: `Studied ${skillName}. ${skillName} +${actualGain}.` },
  };
}

export function applyExercise(state: GameState): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } } {
  const exerciseHealthAdd = getModifier(state, 'exerciseHealthAdd', 0);
  const exerciseStressReductionAdd = getModifier(state, 'exerciseStressReductionAdd', 0);
  
  state.player.health = clamp(state.player.health + 2 + exerciseHealthAdd, 0, 100);
  state.player.energy = clamp(state.player.energy - 5, 0, 100);
  state.player.stress = clamp(state.player.stress - 8 - exerciseStressReductionAdd, 0, 100);
  
  return {
    newState: state,
    logEntry: { day: state.run.day, type: 'info', text: `Exercised. Health +${2 + exerciseHealthAdd}, Stress -${8 + exerciseStressReductionAdd}.` },
  };
}

export function applyRest(state: GameState): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } } {
  const restEnergyAdd = getModifier(state, 'restEnergyAdd', 0);
  const energyGain = 12 + restEnergyAdd;
  const energyCap = getEnergyCap(state);
  
  state.player.energy = clamp(state.player.energy + energyGain, 0, energyCap);
  state.player.stress = clamp(state.player.stress - 6, 0, 100);
  
  return {
    newState: state,
    logEntry: { day: state.run.day, type: 'info', text: `Rested. Energy +${energyGain}.` },
  };
}

export function applyBuildStartup(state: GameState): { newState: GameState; logEntry: { day: number; type: 'info' | 'warn' | 'error'; text: string } } {
  state.player.energy = clamp(state.player.energy - 12, 0, 100);
  
  let stressGain = 7;
  stressGain -= getPerkModifier(state, 'startupStressReduction', 0);
  state.player.stress = clamp(state.player.stress + stressGain, 0, 100);
  
  let progressGain = 6 + Math.floor((state.player.skills.tech + state.player.skills.sales) / 10);
  progressGain += getPerkModifier(state, 'startupProgressBonus', 0);
  state.startup.progress = Math.min(100, state.startup.progress + progressGain);
  
  let logText = `Built startup. Progress: ${state.startup.progress}/100.`;
  if (state.startup.progress >= 100) {
    logText += ' Startup complete! Choose to Sell or Keep.';
  }
  
  return {
    newState: state,
    logEntry: { day: state.run.day, type: 'info', text: logText },
  };
}

