# Perfect Run

A single-player, run-based browser game built with React, TypeScript, and Vite.

## Game Overview

Perfect Run is a 100-day simulation game where you make one action per day to manage your resources, invest in markets, and build skills. Your goal is to maximize your net worth by the end of the run.

## Features

- **100-Day Runs**: Each run lasts exactly 100 days
- **8 Actions**: Work, Study, Exercise, Rest, Invest (Index/Spec), Side Hustle, or Skip
- **Seeded Randomness**: Each run uses a seed for reproducible market returns
- **Skill System**: Build Finance, Sales, and Tech skills
- **Market System**: Invest in Index (stable) or Spec (volatile) assets
- **Burnout System**: High stress can trigger burnout events
- **Best Score Tracking**: LocalStorage saves your best net worth

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to the URL shown in the terminal (usually http://localhost:5173)

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## How to Play

1. **Start Screen**: Click "Start New Run" to begin
2. **Day Screen**: 
   - View your stats (cash, energy, stress, health)
   - Choose one action per day
   - Click "End Day" to advance
3. **End Screen**: View your final net worth and stats

## Game Mechanics

- **Energy**: Required for most actions. Rest to recover.
- **Stress**: Increases with actions. High stress (80+) can trigger burnout.
- **Health**: Affects burnout chance. Exercise to maintain.
- **Skills**: Finance improves market returns, Sales/Tech boost side hustle payouts.
- **Market Returns**: Index is stable, Spec is volatile but higher return potential.

## Technical Details

- Built with React 18 + TypeScript
- State management with useReducer
- Seeded PRNG (mulberry32) for deterministic randomness
- LocalStorage for persistence
- Responsive design with CSS Grid/Flexbox

