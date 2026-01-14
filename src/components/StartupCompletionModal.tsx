import React from 'react';
import { GameState } from '../types/game';

interface StartupCompletionModalProps {
  state: GameState;
  onSell: () => void;
  onKeep: () => void;
}

export function StartupCompletionModal({ state, onSell, onKeep }: StartupCompletionModalProps) {
  const salesBonus = state.player.skills.sales * 50;
  const sellAmount = 2000 + salesBonus;
  const passiveIncome = 25;

  return (
    <div className="modal-overlay">
      <div className="modal startup-completion-modal">
        <h2>🎉 Startup Complete! 🎉</h2>
        <p>Your startup is ready! What would you like to do?</p>
        
        <div className="startup-options">
          <div className="startup-option">
            <h3>Sell</h3>
            <p className="option-amount">+${sellAmount.toFixed(2)}</p>
            <p className="option-details">
              Immediate payout: $2000 base + ${salesBonus} (Sales skill bonus)
            </p>
            <button className="btn btn-primary" onClick={onSell}>
              Sell Startup
            </button>
          </div>
          
          <div className="startup-option">
            <h3>Keep</h3>
            <p className="option-amount">+${passiveIncome}/day</p>
            <p className="option-details">
              Passive income: $25 per day for the rest of the run
            </p>
            <button className="btn btn-primary" onClick={onKeep}>
              Keep Startup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

