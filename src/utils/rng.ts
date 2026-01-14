// Seeded PRNG using mulberry32
export class SeededRNG {
  private state: number;

  constructor(seed: string) {
    // Convert string seed to number
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      const char = seed.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    this.state = hash >>> 0; // Ensure positive
  }

  // Mulberry32 PRNG
  next(): number {
    let t = this.state += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  // Generate random number in range [min, max)
  random(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  // Generate random integer in range [min, max]
  randomInt(min: number, max: number): number {
    return Math.floor(this.random(min, max + 1));
  }

  // Box-Muller transform for normal distribution
  randomNormal(mean: number, std: number): number {
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * std + mean;
  }

  // Get current state for saving
  getState(): number {
    return this.state;
  }

  // Set state for loading
  setState(state: number): void {
    this.state = state;
  }
}

// Generate a random seed string
export function generateSeed(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

