import React, { useReducer, useEffect } from "react";
import { gameReducer } from "./store/gameReducer";
import { initializeGameState } from "./utils/gameLogic";
import {
  getLastRun,
  saveLastRun,
  clearLastRun,
  updateStats,
} from "./utils/storage";
import {
  getProfile,
  saveProfile,
  updateProfileAfterRun,
} from "./utils/profileHelpers";
import { getUnlockedPerks } from "./data/perks";
import { StartScreen } from "./components/StartScreen";
import { DayScreen } from "./components/DayScreen";
import { EndScreen } from "./components/EndScreen";
import { GameState, ActionType, Skills } from "./types/game";
import "./App.css";

type Screen = "start" | "day" | "end";

function App() {
  const [state, dispatch] = useReducer(gameReducer, null, () => {
    const lastRun = getLastRun();
    if (lastRun && !(lastRun as GameState).run.isOver) {
      // Migrate old saved games to include new fields
      const savedState = lastRun as GameState;

      // Ensure actionTakenToday exists
      if (savedState.run.actionTakenToday === undefined) {
        savedState.run.actionTakenToday = false;
      }

      // Ensure career exists
      if (!savedState.career) {
        savedState.career = {
          currentJobId: "clerk",
          unlockedJobs: ["clerk"],
          jobStreakDays: 0,
          lastWorkedDay: 0,
        };
      }

      // Ensure startup exists
      if (!savedState.startup) {
        savedState.startup = {
          unlocked: false,
          progress: 0,
          passiveIncomePerDay: 0,
        };
      }

      // Ensure new run fields exist
      if (!savedState.run.runModifier) {
        savedState.run.runModifier = null;
      }
      if (savedState.run.challengeMode === undefined) {
        savedState.run.challengeMode = null;
      }
      if (!savedState.run.equippedPerks) {
        savedState.run.equippedPerks = [];
      }
      if (!savedState.run.actionCounts) {
        savedState.run.actionCounts = {
          invested: 0,
          worked: 0,
          hustled: 0,
          builtStartup: 0,
        };
      }

      return savedState;
    }
    return initializeGameState();
  });

  const [screen, setScreen] = React.useState<Screen>(() => {
    const lastRun = getLastRun();
    if (lastRun && !(lastRun as GameState).run.isOver) {
      return "day";
    }
    return "start";
  });

  useEffect(() => {
    // Only transition to end screen if we're actually on the day screen and run is over
    if (state.run.isOver && screen === "day") {
      setScreen("end");
      clearLastRun();
      // Update stats when run ends
      updateStats(state);
      // Update profile
      const profile = getProfile();
      const updatedProfile = updateProfileAfterRun(state, profile);
      saveProfile(updatedProfile);
    } else if (screen === "day" && !state.run.isOver) {
      saveLastRun(state);
    }
  }, [state.run.isOver, state, screen]);

  const handleStartNew = () => {
    dispatch({ type: "START_NEW_RUN" });
    // Don't set screen yet - will show constraint selection
  };

  const handlePickConstraint = (constraintId: string) => {
    dispatch({ type: "PICK_CONSTRAINT", constraintId });
    // Don't set screen yet - will show modifier next
  };

  const handlePickModifier = (modifierId: string) => {
    dispatch({ type: "PICK_MODIFIER", modifierId });
    // Check if player has perks available
    const profile = getProfile();
    const availablePerks = getUnlockedPerks(profile);
    if (profile.perkPoints > 0 && availablePerks.length > 0) {
      // Perk selection will be shown by StartScreen
    } else {
      // No perks, go straight to game
      setScreen("day");
    }
  };

  const handleEquipPerks = (perkIds: string[]) => {
    dispatch({ type: "EQUIP_PERKS", perkIds });
    setScreen("day");
  };

  const handleSkipPerks = () => {
    // User skipped perks, just go to day screen
    setScreen("day");
  };

  const handleContinue = () => {
    const lastRun = getLastRun();
    if (lastRun) {
      setScreen("day");
    }
  };

  const handleAction = (
    action: ActionType,
    payload?: {
      skill?: keyof Skills;
      amount?: number;
      allocations?: { index: number; spec: number; bond: number };
    }
  ) => {
    dispatch({ type: "PERFORM_ACTION", action, payload });
  };

  const handleEventChoice = (choiceId: string) => {
    dispatch({ type: "RESOLVE_EVENT_CHOICE", choiceId });
  };

  const handleChangeJob = (jobId: string) => {
    dispatch({ type: "CHANGE_JOB", jobId });
  };

  const handleStartupSell = () => {
    dispatch({ type: "STARTUP_SELL" });
  };

  const handleStartupKeep = () => {
    dispatch({ type: "STARTUP_KEEP" });
  };

  const handleEndDay = () => {
    dispatch({ type: "END_DAY" });
  };

  const handlePlayAgain = () => {
    dispatch({ type: "RESET" });
    setScreen("day");
  };

  const handleReplaySeed = () => {
    dispatch({ type: "START_NEW_RUN", seed: state.run.seed });
    setScreen("day");
  };

  const handleGiveUp = () => {
    dispatch({ type: "RESET" });
    clearLastRun();
    setScreen("start");
  };

  return (
    <div className="app">
      {screen === "start" && (
        <StartScreen
          onStartNew={handleStartNew}
          onPickConstraint={handlePickConstraint}
          onPickModifier={handlePickModifier}
          onEquipPerks={handleEquipPerks}
          onSkipPerks={handleSkipPerks}
          onContinue={handleContinue}
        />
      )}
      {screen === "day" && (
        <DayScreen
          state={state}
          onAction={handleAction}
          onEndDay={handleEndDay}
          onEventChoice={handleEventChoice}
          onChangeJob={handleChangeJob}
          onStartupSell={handleStartupSell}
          onStartupKeep={handleStartupKeep}
          onGiveUp={handleGiveUp}
        />
      )}
      {screen === "end" && (
        <EndScreen
          state={state}
          onPlayAgain={handlePlayAgain}
          onReplaySeed={handleReplaySeed}
        />
      )}
    </div>
  );
}

export default App;
