export type ChallengeMode = {
  id: string;
  name: string;
  description: string;
  restrictions: {
    noSkip?: boolean;
    noRestart?: boolean;
    noJobs?: boolean;
    noHustles?: boolean;
    noRest?: boolean;
    startDebt?: number;
  };
  badge: string;
};

export const challengeModes: ChallengeMode[] = [
  {
    id: 'ironman',
    name: 'Ironman',
    description: 'No skip, no restart. Pure commitment.',
    restrictions: {
      noSkip: true,
      noRestart: true,
    },
    badge: '🏋️',
  },
  {
    id: 'market_only',
    name: 'Market Only',
    description: 'No jobs or hustles. Pure investing.',
    restrictions: {
      noJobs: true,
      noHustles: true,
    },
    badge: '📈',
  },
  {
    id: 'startup_only',
    name: 'Startup Only',
    description: 'Focus entirely on building your startup.',
    restrictions: {
      noJobs: true,
    },
    badge: '🚀',
  },
  {
    id: 'no_rest',
    name: 'No Rest',
    description: 'Cannot use Rest action. Manage energy carefully.',
    restrictions: {
      noRest: true,
    },
    badge: '⚡',
  },
  {
    id: 'debt_hell',
    name: 'Debt Hell',
    description: 'Start with $5000 debt. Good luck.',
    restrictions: {
      startDebt: 5000,
    },
    badge: '💀',
  },
];

export function getChallengeModeById(id: string): ChallengeMode | undefined {
  return challengeModes.find(m => m.id === id);
}

