import { Perk } from '../types/profile';

export const perks: Perk[] = [
  // Investor Tree
  {
    id: 'index_friend',
    name: 'Index Friend',
    description: 'Index mean return +0.02%',
    tree: 'investor',
    unlockRequirement: { playstyleCount: 3 },
    effects: { indexMeanBoost: 0.0002 },
  },
  {
    id: 'calm_markets',
    name: 'Calm Markets',
    description: 'All volatility -10%',
    tree: 'investor',
    unlockRequirement: { playstyleCount: 5 },
    effects: { volatilityReduction: 0.1 },
  },
  {
    id: 'rebalancer',
    name: 'Rebalancer',
    description: 'Rebalance costs 0 energy',
    tree: 'investor',
    unlockRequirement: { playstyleCount: 7 },
    effects: { rebalanceEnergyCost: 0 },
  },
  
  // Hustler Tree
  {
    id: 'fast_talker',
    name: 'Fast Talker',
    description: 'Hustle payout +15%',
    tree: 'hustler',
    unlockRequirement: { playstyleCount: 3 },
    effects: { hustlePayoutMultiplier: 1.15 },
  },
  {
    id: 'thick_skin',
    name: 'Thick Skin',
    description: 'Hustle stress -2',
    tree: 'hustler',
    unlockRequirement: { playstyleCount: 5 },
    effects: { hustleStressReduction: 2 },
  },
  {
    id: 'networker',
    name: 'Networker',
    description: 'Hustle gives +1 reputation',
    tree: 'hustler',
    unlockRequirement: { playstyleCount: 7 },
    effects: { hustleReputationGain: 1 },
  },
  
  // Builder Tree
  {
    id: 'startup_sprint',
    name: 'Startup Sprint',
    description: 'Startup progress +3 per action',
    tree: 'builder',
    unlockRequirement: { playstyleCount: 3 },
    effects: { startupProgressBonus: 3 },
  },
  {
    id: 'product_market_fit',
    name: 'Product Market Fit',
    description: 'First startup sell +$500',
    tree: 'builder',
    unlockRequirement: { playstyleCount: 5 },
    effects: { startupSellBonus: 500 },
  },
  {
    id: 'founder_calm',
    name: 'Founder Calm',
    description: 'Startup stress -3',
    tree: 'builder',
    unlockRequirement: { playstyleCount: 7 },
    effects: { startupStressReduction: 3 },
  },
  
  // Grinder Tree
  {
    id: 'strong_back',
    name: 'Strong Back',
    description: 'Work energy cost -2',
    tree: 'grinder',
    unlockRequirement: { playstyleCount: 3 },
    effects: { workEnergyReduction: 2 },
  },
  {
    id: 'thick_mind',
    name: 'Thick Mind',
    description: 'Work stress -2',
    tree: 'grinder',
    unlockRequirement: { playstyleCount: 5 },
    effects: { workStressReduction: 2 },
  },
  {
    id: 'climber',
    name: 'Climber',
    description: 'Job unlocks at -2 skill requirement',
    tree: 'grinder',
    unlockRequirement: { playstyleCount: 7 },
    effects: { jobUnlockReduction: 2 },
  },
  
  // Survival Tree
  {
    id: 'resilient',
    name: 'Resilient',
    description: 'Burnout cash loss -50%',
    tree: 'survival',
    unlockRequirement: { runsPlayed: 5 },
    effects: { burnoutCashLossReduction: 0.5 },
  },
  {
    id: 'stoic',
    name: 'Stoic',
    description: 'Stress drift -1',
    tree: 'survival',
    unlockRequirement: { runsPlayed: 10 },
    effects: { stressDriftReduction: 1 },
  },
  {
    id: 'healthy',
    name: 'Healthy',
    description: 'Health decay removed',
    tree: 'survival',
    unlockRequirement: { runsPlayed: 15 },
    effects: { healthDecayReduction: 1.0 },
  },
];

export function getPerkById(id: string): Perk | undefined {
  return perks.find(p => p.id === id);
}

export function getUnlockedPerks(profile: any): Perk[] {
  return perks.filter(perk => {
    if (profile.unlockedPerks.includes(perk.id)) return true;
    
    const req = perk.unlockRequirement;
    if (!req) return true;
    
    if (req.playstyleCount) {
      const playstyleCount = Math.max(
        profile.playstyleStats.investor,
        profile.playstyleStats.grinder,
        profile.playstyleStats.hustler,
        profile.playstyleStats.builder
      );
      if (playstyleCount < req.playstyleCount) return false;
    }
    
    if (req.runsPlayed && profile.runsPlayed < req.runsPlayed) return false;
    if (req.prestigeLevel && profile.prestigeLevel < req.prestigeLevel) return false;
    
    return true;
  });
}

