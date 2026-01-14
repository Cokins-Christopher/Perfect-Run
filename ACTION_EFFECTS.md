# Action Effects Reference

This document shows all the energy, stress, and health effects for each action.

## Core Actions

### Work Job

**Energy Cost:** Varies by job (see Jobs section below)
**Stress Gain:** Varies by job (see Jobs section below)
**Health:** No change
**Cash:** Varies by job

**Fallback (if no job found):**

- Energy: -12
- Stress: +3
- Cash: +80

### Study

**Energy Cost:** -10
**Stress Gain:** +2 (base)

- If stress > 70: +1 extra stress (total +3)
- Can be modified by constraints (e.g., Investor Mindset: +2 stress)
  **Health:** No change
  **Skill Gain:** +1 (can be +2 with Exam Week event)

### Exercise

**Energy Cost:** -8
**Stress Reduction:** -6 (base)

- Can be modified by constraints (e.g., Burnout Prone: -8 total)
  **Health Gain:** +2 (base)
- Can be modified by constraints (e.g., Health Focus: +4 total)

### Rest

**Energy Gain:** +18 (base)

- Can be modified by constraints (e.g., Minimalist: +25 total)
- Capped by energy cap (default 100, can be 80 with Low Energy Cap constraint)
  **Stress Reduction:** -3
  **Health:** No change

### Invest Index

**Energy Cost:** -4
**Stress Gain:** +1
**Health:** No change

### Invest Spec

**Energy Cost:** -4
**Stress Gain:** +2
**Health:** No change

### Invest Bond

**Energy Cost:** -4
**Stress Gain:** +1
**Health:** No change

### Rebalance

**Energy Cost:** -6
**Stress Gain:** +1
**Health:** No change
**Transaction Fee:** 0.2% of total portfolio value

### Side Hustle

**Energy Cost:** -14 (base)

- Can be modified by constraints (e.g., Hustler: -16 total)
  **Stress Gain:** +4
  **Health:** No change
  **Cash:** Base 40 + bonus (see payout formula)

### Build Startup

**Energy Cost:** -18
**Stress Gain:** +6
**Health:** No change
**Progress:** +6 base + floor((tech + sales) / 10)

### Skip Day

**Energy:** No change
**Stress:** No change
**Health:** No change

## Jobs (Work Job action uses these)

### Clerk

- Energy: -12
- Stress: +3
- Pay: $80

### Analyst

- Energy: -14
- Stress: +5
- Pay: $130
- Side effect: Reputation +1

### Sales Rep

- Energy: -14
- Stress: +4
- Pay: Variable ($70 + rng _ sales _ 6)
- Side effect: Reputation +2 if high commission

### Developer

- Energy: -13
- Stress: +3
- Pay: $150

### Consultant

- Energy: -16
- Stress: +6
- Pay: $190
- Side effect: Reputation +2

### Quant Intern

- Energy: -15
- Stress: +5
- Pay: $175
- Side effect: Spec volatility reduced slightly

## End-of-Day Passive Effects

### Passive Drift (every day)

- **Stress:** +1 (base)
  - After Day 40: +1 more if health > 70, +2 more if health <= 70
  - Can be modified by constraints (e.g., No Job: +1, Social Butterfly: +1)
  - Can be modified by active effects (e.g., Exam Week: +1)
  - Multiplied by stressGainMultiplier (e.g., Low Energy Cap: 0.8x)
- **Energy:** -1
- **Health:** -0.2 (base)
  - Can be modified by constraints (e.g., Health Focus: -0.5 if no exercise)

### Debt Interest (if debt > 0)

- **Cash:** -$5/day (default, can be modified by constraint)
- Debt increases if cash insufficient

### Startup Passive Income (if kept startup)

- **Cash:** +$25/day

## Burnout System

**Trigger:** Stress >= 80
**Chance:** Base 20% + modifiers

- Stress factor: (stress - 80) \* 0.015
- Health factor: -(health - 50) \* 0.002
- Can be modified by constraints (e.g., Burnout Prone: +10%)
- Can be modified by active effects (e.g., Health Scare Ignored: +15%)
- Clamped between 5% and 80%

**If burnout triggers:**

- Burnout count: +1
- Cash: -$150 (or all cash if less)
- Energy: Set to max(energy, 20)
- Stress: -25

## Energy Requirements (for canPerformAction check)

- Work Job: 12 (uses job.energyCost)
- Study: 10
- Exercise: 8
- Rest: 0 (always available)
- Invest Index: 4
- Invest Spec: 4
- Invest Bond: 4
- Rebalance: 6 (but check returns true, so always available)
- Side Hustle: 14
- Build Startup: 18
- Skip Day: 0 (always available)

## Notes for Balancing

1. **Energy Management:** Players start with 80 energy. Rest gives +18, so one rest can recover from most single actions.

2. **Stress Management:** Stress increases from most actions and passive drift. Exercise (-6) and Rest (-3) are the main ways to reduce it.

3. **Health Decay:** Health slowly decays (-0.2/day) unless maintained with Exercise (+2).

4. **Action Economy:** Players can only take ONE action per day, then must end the day.

5. **Passive Drift Scaling:** After Day 40, stress drift increases significantly, making the late game harder.

6. **Burnout Risk:** High stress (80+) creates burnout risk, which can cause significant cash loss.
