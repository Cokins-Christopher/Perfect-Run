import { GameState } from '../types/game';
import { getPerkById } from '../data/perks';

export function getEquippedPerks(state: GameState) {
  return state.run.equippedPerks
    .map(id => getPerkById(id))
    .filter(p => p !== undefined);
}

export function applyPerkEffects(state: GameState, baseValue: number, effectKey: string): number {
  const perks = getEquippedPerks(state);
  let value = baseValue;
  
  for (const perk of perks) {
    const effect = perk.effects[effectKey as keyof typeof perk.effects];
    if (effect !== undefined) {
      if (effectKey.includes('Multiplier')) {
        value *= (effect as number);
      } else if (effectKey.includes('Reduction') || effectKey.includes('Bonus')) {
        value += (effect as number);
      } else {
        value = effect as number; // Direct override (like rebalanceEnergyCost: 0)
      }
    }
  }
  
  return value;
}

export function getPerkModifier(state: GameState, key: string, defaultValue: number = 0): number {
  const perks = getEquippedPerks(state);
  let total = defaultValue;
  
  for (const perk of perks) {
    const effect = perk.effects[key as keyof typeof perk.effects];
    if (effect !== undefined) {
      total += (effect as number);
    }
  }
  
  return total;
}

