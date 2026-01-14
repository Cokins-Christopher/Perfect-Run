import { GameState } from '../types/game';
import { clamp } from './gameLogic';

export function getModifier(state: GameState, key: string, defaultValue: number = 1): number {
  if (!state.run.constraint) return defaultValue;
  return state.run.constraint.modifiers[key] ?? defaultValue;
}

export function getFlag(state: GameState, key: string): boolean {
  if (!state.run.constraint) return false;
  return state.run.constraint.flags[key] ?? false;
}

export function getActiveEffectModifier(state: GameState, key: string, defaultValue: number = 0): number {
  let total = defaultValue;
  for (const effect of state.run.activeEffects) {
    total += effect.modifiers[key] ?? 0;
  }
  return total;
}

export function getEnergyCap(state: GameState): number {
  const cap = getModifier(state, 'energyCap', 100);
  return cap;
}

export function applyConstraintModifiers(state: GameState): GameState {
  // Apply energy cap
  const energyCap = getEnergyCap(state);
  state.player.energy = clamp(state.player.energy, 0, energyCap);
  
  return state;
}

