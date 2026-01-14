import { GameState, GameAction } from '../types/game';
import { initializeGameState, applyAction, applyEndOfDay } from '../utils/gameLogic';
import { constraints } from '../data/constraints';
import { getUnlockedJobs, checkJobRequirements, jobs } from '../data/jobs';
import { getRandomEvent } from '../data/events';
import { runModifiers, getRandomModifier } from '../data/runModifiers';
import { getPerkModifier } from '../utils/perkHelpers';
import { SeededRNG } from '../utils/rng';
import { clamp } from '../utils/gameLogic';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_NEW_RUN': {
      const newState = initializeGameState(action.seed);
      // Set challenge mode if provided
      if (action.challengeMode) {
        newState.run.challengeMode = action.challengeMode;
      }
      // Don't set constraint yet - will be picked in PICK_CONSTRAINT
      return newState;
    }

    case 'PICK_MODIFIER': {
      const modifier = runModifiers.find(m => m.id === action.modifierId);
      if (!modifier) return state;
      
      const newState = { ...state };
      newState.run.runModifier = modifier;
      newState.run.log.push({
        day: 1,
        type: 'info',
        text: `Run Modifier: ${modifier.name} - ${modifier.description}`,
      });
      return newState;
    }

    case 'EQUIP_PERKS': {
      const newState = { ...state };
      // Limit to 3 perks
      newState.run.equippedPerks = action.perkIds.slice(0, 3);
      if (newState.run.equippedPerks.length > 0) {
        newState.run.log.push({
          day: newState.run.day,
          type: 'info',
          text: `Equipped ${newState.run.equippedPerks.length} perk(s).`,
        });
      }
      return newState;
    }

    case 'PICK_CONSTRAINT': {
      const constraintDef = constraints.find(c => c.id === action.constraintId);
      if (!constraintDef) return state;
      
      // Create a deep copy to avoid mutation
      const newState: GameState = {
        ...state,
        run: {
          ...state.run,
          log: [...state.run.log],
          activeEffects: [...state.run.activeEffects],
        },
        player: {
          ...state.player,
          skills: { ...state.player.skills },
        },
        portfolio: { ...state.portfolio },
        market: { ...state.market },
        career: { ...state.career },
        startup: { ...state.startup },
        ui: { ...state.ui },
      };
      
      const appliedState = constraintDef.apply(newState);
      
      appliedState.run.log.push({
        day: 1,
        type: 'info',
        text: `Constraint selected: ${constraintDef.name}`,
      });
      
      return appliedState;
    }

    case 'PERFORM_ACTION': {
      const { newState, logEntry } = applyAction(state, action.action, action.payload);
      if (logEntry) {
        newState.run.log.push(logEntry);
      }
      
      // Track action counts for playstyle classification
      if (action.action === 'INVEST_INDEX' || action.action === 'INVEST_SPEC' || action.action === 'INVEST_BOND' || action.action === 'REBALANCE') {
        newState.run.actionCounts.invested += 1;
      } else if (action.action === 'WORK_JOB') {
        newState.run.actionCounts.worked += 1;
      } else if (action.action === 'SIDE_HUSTLE') {
        newState.run.actionCounts.hustled += 1;
      } else if (action.action === 'BUILD_STARTUP') {
        newState.run.actionCounts.builtStartup += 1;
      }
      
      // Check for job unlocks after Study
      if (action.action === 'STUDY') {
        const unlocked = getUnlockedJobs(newState);
        const newlyUnlocked = unlocked.filter(id => !state.career.unlockedJobs.includes(id));
        newlyUnlocked.forEach(jobId => {
          const job = jobs.find(j => j.id === jobId);
          if (job) {
            newState.career.unlockedJobs.push(jobId);
            newState.run.log.push({
              day: newState.run.day,
              type: 'info',
              text: job.unlockMessage,
            });
          }
        });
      }
      
      // Check for startup unlock (any 2 skills >= 15)
      if (!newState.startup.unlocked) {
        const skills = [newState.player.skills.finance, newState.player.skills.sales, newState.player.skills.tech];
        const skillsAt15 = skills.filter(s => s >= 15).length;
        if (skillsAt15 >= 2) {
          newState.startup.unlocked = true;
          newState.run.log.push({
            day: newState.run.day,
            type: 'info',
            text: 'Startup unlocked! You can now Build Startup.',
          });
        }
      }
      
      return newState;
    }

    case 'END_DAY': {
      let newState = applyEndOfDay(state);
      
      // Check for event trigger (before day increments, so check current day + 1)
      const nextDay = state.run.day + 1;
      if (!newState.run.isOver && 
          nextDay >= 5 && 
          newState.run.eventsTriggered < newState.run.targetEventCount &&
          nextDay !== newState.run.lastEventDay) {
        
        const baseEventChance = 0.06;
        let eventChance = baseEventChance;
        if (nextDay > 30) eventChance += 0.02;
        if (newState.player.reputation >= 50) eventChance += 0.01;
        
        const rng = new SeededRNG(newState.run.seed);
        rng.setState(newState.run.rngState);
        
        if (rng.next() < eventChance) {
          const event = getRandomEvent(newState, rng);
          if (event) {
            newState.run.eventQueue.push(event);
            newState.ui.activeModal = 'EVENT';
            newState.run.eventsTriggered += 1;
            newState.run.lastEventDay = nextDay;
            newState.run.rngState = rng.getState();
          }
        }
      }
      
      return newState;
    }

    case 'TRIGGER_EVENT': {
      // Event already in queue, just show modal
      const newState = { ...state };
      newState.ui.activeModal = 'EVENT';
      return newState;
    }

    case 'RESOLVE_EVENT_CHOICE': {
      const newState = { ...state };
      const currentEvent = newState.run.eventQueue[0];
      if (!currentEvent) return state;
      
      const choice = currentEvent.choices.find(c => c.id === action.choiceId);
      if (!choice) return state;
      
      const rng = new SeededRNG(newState.run.seed);
      rng.setState(newState.run.rngState);
      
      const updatedState = choice.effect(newState, rng);
      updatedState.run.rngState = rng.getState();
      
      if (choice.outcomeText) {
        updatedState.run.log.push({
          day: updatedState.run.day,
          type: 'info',
          text: `Event: ${currentEvent.title} → ${choice.outcomeText(updatedState)}`,
        });
      }
      
      updatedState.run.eventQueue.shift();
      updatedState.ui.activeModal = 'NONE';
      
      return updatedState;
    }

    case 'CHANGE_JOB': {
      const newState = { ...state };
      if (newState.career.unlockedJobs.includes(action.jobId)) {
        newState.career.currentJobId = action.jobId;
        const job = jobs.find(j => j.id === action.jobId);
        if (job) {
          newState.run.log.push({
            day: newState.run.day,
            type: 'info',
            text: `Changed job to ${job.name}.`,
          });
        }
        newState.ui.activeModal = 'NONE';
      }
      return newState;
    }

    case 'TOAST': {
      const newState = { ...state };
      newState.ui.toast = action.message;
      return newState;
    }

    case 'STARTUP_SELL': {
      const newState = { ...state };
      const salesBonus = newState.player.skills.sales * 50;
      let sellAmount = 2000 + salesBonus;
      
      // Apply perk: Product Market Fit gives +500 on first sell
      const sellBonus = getPerkModifier(newState, 'startupSellBonus', 0);
      sellAmount += sellBonus;
      
      newState.player.cash += sellAmount;
      newState.startup.progress = 0;
      newState.startup.unlocked = false;
      newState.run.log.push({
        day: newState.run.day,
        type: 'info',
        text: `Sold startup for $${sellAmount.toFixed(2)}.`,
      });
      return newState;
    }

    case 'STARTUP_KEEP': {
      const newState = { ...state };
      newState.startup.passiveIncomePerDay = 25;
      newState.startup.progress = 0;
      newState.run.log.push({
        day: newState.run.day,
        type: 'info',
        text: 'Kept startup. Passive income: $25/day.',
      });
      return newState;
    }

    case 'CLEAR_TOAST': {
      const newState = { ...state };
      newState.ui.toast = null;
      return newState;
    }

    case 'RESET':
      return initializeGameState();

    default:
      return state;
  }
}

