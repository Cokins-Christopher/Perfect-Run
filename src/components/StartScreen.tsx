import React, { useState, useEffect } from 'react';
import { BestScore } from '../types/game';
import { getBestScore, getLastRun } from '../utils/storage';
import { getRandomConstraints, ConstraintDefinition } from '../data/constraints';
import { getProfile } from '../utils/profileHelpers';
import { getRandomModifier, runModifiers } from '../data/runModifiers';
import { getUnlockedPerks } from '../data/perks';
import { challengeModes } from '../data/challengeModes';
import { PerkSelectionModal } from './PerkSelectionModal';

interface StartScreenProps {
  onStartNew: () => void;
  onPickConstraint: (constraintId: string) => void;
  onPickModifier: (modifierId: string) => void;
  onEquipPerks: (perkIds: string[]) => void;
  onSkipPerks: () => void;
  onContinue?: () => void;
}

export function StartScreen({ onStartNew, onPickConstraint, onPickModifier, onEquipPerks, onSkipPerks, onContinue }: StartScreenProps) {
  const bestScore: BestScore | null = getBestScore();
  const hasLastRun = getLastRun() !== null;
  const profile = getProfile();
  const [showConstraints, setShowConstraints] = useState(false);
  const [showModifier, setShowModifier] = useState(false);
  const [showPerks, setShowPerks] = useState(false);
  const [constraintOptions, setConstraintOptions] = useState<ConstraintDefinition[]>([]);
  const [selectedConstraint, setSelectedConstraint] = useState<string | null>(null);
  const [randomModifier] = useState(() => getRandomModifier());

  const handleStartNew = () => {
    const options = getRandomConstraints(3);
    setConstraintOptions(options);
    setShowConstraints(true);
  };

  const handlePickConstraint = (constraintId: string) => {
    setSelectedConstraint(constraintId);
    onPickConstraint(constraintId);
    setShowConstraints(false);
    // Show modifier selection next
    setShowModifier(true);
  };

  const handlePickModifier = (modifierId: string) => {
    onPickModifier(modifierId);
    setShowModifier(false);
    // Show perk selection if player has perks available and perk points > 0
    const availablePerks = getUnlockedPerks(profile);
    if (profile.perkPoints > 0 && availablePerks.length > 0) {
      setShowPerks(true);
    } else {
      // No perks to show, go to game
      // This will be handled by App.tsx when modifier is picked
    }
  };

  const handleEquipPerks = (perkIds: string[]) => {
    onEquipPerks(perkIds);
    setShowPerks(false);
  };

  const handleSkipPerks = () => {
    setShowPerks(false);
    onSkipPerks();
  };

  if (showConstraints) {
    return (
      <div className="start-screen">
        <div className="start-content constraint-selection">
          <h1 className="title">Choose Your Constraint</h1>
          <p className="subtitle">Each run has a unique challenge. Pick one to start:</p>
          
          <div className="constraints-grid">
            {constraintOptions.map((constraint) => (
              <div key={constraint.id} className="constraint-card">
                <h3>{constraint.name}</h3>
                <p>{constraint.description}</p>
                <button
                  className="btn btn-primary"
                  onClick={() => handlePickConstraint(constraint.id)}
                >
                  Pick This
                </button>
              </div>
            ))}
          </div>
          
          <button
            className="btn btn-secondary"
            onClick={() => setShowConstraints(false)}
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (showModifier) {
    return (
      <div className="start-screen">
        <div className="start-content modifier-selection">
          <h1 className="title">Run Modifier</h1>
          <p className="subtitle">This run will have a special modifier:</p>
          
          <div className="modifier-card">
            <h3>{randomModifier.name}</h3>
            <p>{randomModifier.description}</p>
            <button
              className="btn btn-primary"
              onClick={() => handlePickModifier(randomModifier.id)}
            >
              Accept Modifier
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showPerks) {
    return (
      <PerkSelectionModal
        profile={profile}
        onConfirm={handleEquipPerks}
        onSkip={handleSkipPerks}
      />
    );
  }

  return (
    <div className="start-screen">
      <div className="start-content">
        <h1 className="title">Perfect Run</h1>
        <p className="subtitle">100-day run. One action per day. Beat your best net worth.</p>
        
        {/* Profile Stats */}
        {profile.runsPlayed > 0 && (
          <div className="profile-stats">
            <h3>Your Profile</h3>
            <div className="profile-grid">
              <div className="profile-stat">
                <span className="stat-label">Runs:</span>
                <span className="stat-value">{profile.runsPlayed}</span>
              </div>
              <div className="profile-stat">
                <span className="stat-label">Best:</span>
                <span className="stat-value">${profile.bestNetWorth.toFixed(0)}</span>
              </div>
              <div className="profile-stat">
                <span className="stat-label">Prestige:</span>
                <span className="stat-value">{profile.prestigeLevel}</span>
              </div>
              <div className="profile-stat">
                <span className="stat-label">Perk Points:</span>
                <span className="stat-value">{profile.perkPoints}</span>
              </div>
            </div>
            <div className="playstyle-display">
              <strong>Playstyle:</strong> {getDominantPlaystyle(profile)}
            </div>
          </div>
        )}
        
        {bestScore && (
          <div className="best-score">
            <h3>Best Score</h3>
            <p>Net Worth: ${bestScore.bestNetWorth.toFixed(2)}</p>
            <p>Seed: {bestScore.bestSeed}</p>
            <p>Date: {new Date(bestScore.date).toLocaleDateString()}</p>
          </div>
        )}

        <div className="button-group">
          <button className="btn btn-primary" onClick={handleStartNew}>
            Start New Run
          </button>
          {hasLastRun && onContinue && (
            <button className="btn btn-secondary" onClick={onContinue}>
              Continue Last Run
            </button>
          )}
        </div>
        
        {/* Challenge Modes - show after some runs */}
        {profile.runsPlayed >= 3 && (
          <div className="challenge-modes">
            <h3>Challenge Modes</h3>
            <p className="small-text">Special run types for experienced players</p>
            <div className="challenge-grid">
              {challengeModes.map(mode => (
                <div key={mode.id} className="challenge-card">
                  <span className="challenge-badge">{mode.badge}</span>
                  <h4>{mode.name}</h4>
                  <p className="small-text">{mode.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getDominantPlaystyle(profile: any): string {
  const stats = profile.playstyleStats;
  const max = Math.max(stats.investor, stats.grinder, stats.hustler, stats.builder);
  if (max === 0) return 'New Player';
  if (stats.investor === max) return 'Investor';
  if (stats.grinder === max) return 'Grinder';
  if (stats.hustler === max) return 'Hustler';
  if (stats.builder === max) return 'Builder';
  return 'Balanced';
}

