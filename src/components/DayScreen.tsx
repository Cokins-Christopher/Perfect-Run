import React, { useState, useEffect } from 'react';
import { GameState, ActionType, Skills } from '../types/game';
import { calculateNetWorth, canPerformAction } from '../utils/gameLogic';
import { getJobById } from '../data/jobs';
import { EventModal } from './EventModal';
import { JobSelectionModal } from './JobSelectionModal';
import { RebalanceModal } from './RebalanceModal';
import { StartupCompletionModal } from './StartupCompletionModal';

interface DayScreenProps {
  state: GameState;
  onAction: (action: ActionType, payload?: { skill?: keyof Skills; amount?: number; allocations?: { index: number; spec: number; bond: number } }) => void;
  onEndDay: () => void;
  onEventChoice: (choiceId: string) => void;
  onChangeJob: (jobId: string) => void;
  onStartupSell?: () => void;
  onStartupKeep?: () => void;
  onGiveUp?: () => void;
}

export function DayScreen({ state, onAction, onEndDay, onEventChoice, onChangeJob, onStartupSell, onStartupKeep, onGiveUp }: DayScreenProps) {
  const [showGiveUpConfirm, setShowGiveUpConfirm] = useState(false);
  const [showStudyModal, setShowStudyModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [showJobModal, setShowJobModal] = useState(false);
  const [showRebalanceModal, setShowRebalanceModal] = useState(false);
  const [investType, setInvestType] = useState<'index' | 'spec' | 'bond'>('index');
  const [investAmount, setInvestAmount] = useState('');
  const netWorth = calculateNetWorth(state);
  const actionTaken = state.run.actionTakenToday;
  const currentJob = getJobById(state.career?.currentJobId || 'clerk');

  // Check for event in queue
  useEffect(() => {
    if (state.run.eventQueue.length > 0 && state.ui.activeModal === 'EVENT') {
      // Event modal will be shown
    }
  }, [state.run.eventQueue, state.ui.activeModal]);

  // Check for startup completion
  useEffect(() => {
    if (state.startup.progress >= 100 && state.startup.passiveIncomePerDay === 0) {
      // Startup completion modal should be shown
    }
  }, [state.startup.progress, state.startup.passiveIncomePerDay]);

  const handleInvest = (type: 'index' | 'spec' | 'bond') => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      return;
    }
    setInvestType(type);
    setInvestAmount('');
    setShowInvestModal(true);
  };

  const handleInvestSubmit = () => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      setShowInvestModal(false);
      return;
    }
    const amount = parseInt(investAmount);
    if (amount > 0 && amount <= state.player.cash) {
      if (investType === 'index') {
        onAction('INVEST_INDEX', { amount });
      } else if (investType === 'spec') {
        onAction('INVEST_SPEC', { amount });
      } else {
        onAction('INVEST_BOND', { amount });
      }
      setShowInvestModal(false);
      setInvestAmount('');
    }
  };

  const handleQuickInvest = (percent: number) => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      setShowInvestModal(false);
      return;
    }
    const amount = Math.floor(state.player.cash * percent);
    if (amount > 0) {
      if (investType === 'index') {
        onAction('INVEST_INDEX', { amount });
      } else if (investType === 'spec') {
        onAction('INVEST_SPEC', { amount });
      } else {
        onAction('INVEST_BOND', { amount });
      }
      setShowInvestModal(false);
      setInvestAmount('');
    }
  };

  const handleAction = (action: ActionType) => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      return;
    }
    if (action === 'STUDY') {
      setShowStudyModal(true);
      return;
    }
    if (action === 'REBALANCE') {
      setShowRebalanceModal(true);
      return;
    }
    if (canPerformAction(state, action)) {
      onAction(action);
    } else {
      alert('Too tired. Rest or skip.');
    }
  };

  const handleStudy = (skill: keyof Skills) => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      setShowStudyModal(false);
      return;
    }
    if (canPerformAction(state, 'STUDY')) {
      onAction('STUDY', { skill });
      setShowStudyModal(false);
    } else {
      alert('Too tired. Rest or skip.');
    }
  };


  const handleRebalance = (allocations: { index: number; spec: number; bond: number }) => {
    if (actionTaken) {
      alert('You have already taken an action today. End the day to continue.');
      return;
    }
    onAction('REBALANCE', { allocations });
  };

  const recentLogs = state.run.log.slice(-6);
  const currentEvent = state.run.eventQueue[0];
  const showEventModal = currentEvent && state.ui.activeModal === 'EVENT';
  const showStartupCompletion = state.startup.progress >= 100 && state.startup.passiveIncomePerDay === 0;

  return (
    <div className="day-screen">
      <div className="header">
        <div className="header-row">
          <h2>Day {state.run.day} / {state.run.maxDays}</h2>
          <div className="seed-display">Seed: {state.run.seed}</div>
        </div>
        <div className="net-worth">Net Worth: ${netWorth.toFixed(2)}</div>
        {state.run.constraint && (
          <div className="constraint-badge">Constraint: {state.run.constraint.name}</div>
        )}
        {actionTaken && (
          <div className="action-taken-notice">
            ✓ Action taken today. End the day to continue.
          </div>
        )}
      </div>

      {/* Career Section */}
      <div className="career-section">
        <h3>Career</h3>
        <div className="career-info">
          <div className="current-job">
            <span>Current Job: <strong>{currentJob?.name || 'None'}</strong></span>
            <button className="btn btn-small" onClick={() => setShowJobModal(true)}>
              Change Job
            </button>
          </div>
          <div className="career-stats">
            <span>Reputation: {state.player.reputation}</span>
            <span>Streak: {state.career?.jobStreakDays || 0} days</span>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Cash</h3>
          <p className="stat-value">${state.player.cash.toFixed(2)}</p>
          {state.player.debt > 0 && (
            <p className="debt-indicator">Debt: ${state.player.debt.toFixed(2)}</p>
          )}
        </div>

        <div className="stat-card">
          <h3>Energy</h3>
          <div className="bar-container">
            <div className="bar energy-bar" style={{ width: `${state.player.energy}%` }}></div>
          </div>
          <p className="stat-value">{state.player.energy.toFixed(0)}</p>
        </div>

        <div className="stat-card">
          <h3>Stress</h3>
          <div className="bar-container">
            <div className="bar stress-bar" style={{ width: `${state.player.stress}%` }}></div>
          </div>
          <p className="stat-value">{state.player.stress.toFixed(0)}</p>
        </div>

        <div className="stat-card">
          <h3>Health</h3>
          <div className="bar-container">
            <div className="bar health-bar" style={{ width: `${state.player.health}%` }}></div>
          </div>
          <p className="stat-value">{state.player.health.toFixed(0)}</p>
        </div>
      </div>

      <div className="skills-section">
        <h3>Skills</h3>
        <div className="skills-grid">
          <div className="skill-item">Finance: {state.player.skills.finance}</div>
          <div className="skill-item">Sales: {state.player.skills.sales}</div>
          <div className="skill-item">Tech: {state.player.skills.tech}</div>
        </div>
      </div>

      {/* Startup Progress */}
      {state.startup.unlocked && (
        <div className="startup-section">
          <h3>Startup</h3>
          <div className="startup-progress">
            <div className="progress-bar-container">
              <div 
                className="progress-bar" 
                style={{ width: `${state.startup.progress}%` }}
              ></div>
            </div>
            <p>Progress: {state.startup.progress}/100</p>
            {state.startup.passiveIncomePerDay > 0 && (
              <p className="passive-income">Passive Income: ${state.startup.passiveIncomePerDay}/day</p>
            )}
          </div>
        </div>
      )}

      <div className="portfolio-section">
        <h3>Portfolio</h3>
        <div className="portfolio-grid">
          <div className="portfolio-item">
            <div>Index: ${state.portfolio.indexValue.toFixed(2)}</div>
            <div className={`return ${state.market.indexReturnToday >= 0 ? 'positive' : 'negative'}`}>
              {state.market.indexReturnToday >= 0 ? '+' : ''}
              {(state.market.indexReturnToday * 100).toFixed(2)}%
            </div>
          </div>
          <div className="portfolio-item">
            <div>Spec: ${state.portfolio.specValue.toFixed(2)}</div>
            <div className={`return ${state.market.specReturnToday >= 0 ? 'positive' : 'negative'}`}>
              {state.market.specReturnToday >= 0 ? '+' : ''}
              {(state.market.specReturnToday * 100).toFixed(2)}%
            </div>
          </div>
          <div className="portfolio-item">
            <div>Bond: ${state.portfolio.bondValue.toFixed(2)}</div>
            <div className={`return ${state.market.bondReturnToday >= 0 ? 'positive' : 'negative'}`}>
              {state.market.bondReturnToday >= 0 ? '+' : ''}
              {(state.market.bondReturnToday * 100).toFixed(2)}%
            </div>
          </div>
        </div>
      </div>

      <div className="actions-section">
        <h3>Actions</h3>
        <div className="actions-grid">
          <button
            className="action-btn"
            onClick={() => handleAction('WORK_JOB')}
            disabled={actionTaken || !canPerformAction(state, 'WORK_JOB') || state.run.constraint?.flags.noJob}
            title={state.run.constraint?.flags.noJob ? 'Work Job disabled by constraint' : ''}
          >
            Work ({currentJob?.name || 'Job'})
          </button>
          <button
            className="action-btn"
            onClick={() => handleAction('STUDY')}
            disabled={actionTaken || !canPerformAction(state, 'STUDY')}
          >
            Study
          </button>
          <button
            className="action-btn"
            onClick={() => handleAction('EXERCISE')}
            disabled={actionTaken || !canPerformAction(state, 'EXERCISE')}
          >
            Exercise
          </button>
          <button
            className="action-btn"
            onClick={() => handleAction('REST')}
            disabled={actionTaken}
          >
            Rest
          </button>
          <button
            className="action-btn"
            onClick={() => handleInvest('index')}
            disabled={actionTaken || state.player.cash <= 0}
          >
            Invest Index
          </button>
          <button
            className="action-btn"
            onClick={() => handleInvest('spec')}
            disabled={actionTaken || state.player.cash <= 0}
          >
            Invest Spec
          </button>
          <button
            className="action-btn"
            onClick={() => handleInvest('bond')}
            disabled={actionTaken || state.player.cash <= 0}
          >
            Invest Bond
          </button>
          <button
            className="action-btn"
            onClick={() => handleAction('REBALANCE')}
            disabled={actionTaken || (state.portfolio.indexValue + state.portfolio.specValue + state.portfolio.bondValue) === 0}
          >
            Rebalance
          </button>
          <button
            className="action-btn"
            onClick={() => handleAction('SIDE_HUSTLE')}
            disabled={actionTaken || !canPerformAction(state, 'SIDE_HUSTLE')}
          >
            Side Hustle
          </button>
          {state.startup.unlocked && (
            <button
              className="action-btn"
              onClick={() => handleAction('BUILD_STARTUP')}
              disabled={actionTaken || !canPerformAction(state, 'BUILD_STARTUP') || state.startup.progress >= 100}
            >
              Build Startup
            </button>
          )}
          <button
            className="action-btn"
            onClick={() => handleAction('SKIP_DAY')}
            disabled={actionTaken}
          >
            Skip Day
          </button>
        </div>
      </div>

      <div className="log-section">
        <h3>Log</h3>
        <div className="log-entries">
          {recentLogs.map((entry, idx) => (
            <div key={idx} className={`log-entry log-${entry.type}`}>
              Day {entry.day}: {entry.text}
            </div>
          ))}
        </div>
      </div>

      <div className="day-actions">
        <button className="btn btn-primary end-day-btn" onClick={onEndDay}>
          End Day
        </button>
        {onGiveUp && (
          <button 
            className="btn btn-secondary give-up-btn" 
            onClick={() => setShowGiveUpConfirm(true)}
          >
            Give Up
          </button>
        )}
      </div>

      {showGiveUpConfirm && onGiveUp && (
        <div className="modal-overlay" onClick={() => setShowGiveUpConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Give Up Run?</h3>
            <p>Are you sure you want to abandon this run? All progress will be lost.</p>
            <div className="modal-buttons">
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  onGiveUp();
                  setShowGiveUpConfirm(false);
                }}
              >
                Yes, Give Up
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowGiveUpConfirm(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showStudyModal && (
        <div className="modal-overlay" onClick={() => setShowStudyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Choose Skill to Study</h3>
            <div className="modal-buttons">
              <button className="btn" onClick={() => handleStudy('finance')}>Finance</button>
              <button className="btn" onClick={() => handleStudy('sales')}>Sales</button>
              <button className="btn" onClick={() => handleStudy('tech')}>Tech</button>
              <button className="btn btn-secondary" onClick={() => setShowStudyModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showInvestModal && (
        <div className="modal-overlay" onClick={() => setShowInvestModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Invest in {investType === 'index' ? 'Index' : investType === 'spec' ? 'Spec' : 'Bond'}</h3>
            <p>Available: ${state.player.cash.toFixed(2)}</p>
            <div className="risk-label">
              {investType === 'bond' && <span className="low-risk">Low Risk</span>}
              {investType === 'index' && <span className="medium-risk">Medium Risk</span>}
              {investType === 'spec' && <span className="high-risk">High Risk</span>}
            </div>
            <div className="quick-buttons">
              <button className="btn btn-small" onClick={() => handleQuickInvest(0.25)}>25%</button>
              <button className="btn btn-small" onClick={() => handleQuickInvest(0.5)}>50%</button>
              <button className="btn btn-small" onClick={() => handleQuickInvest(1)}>100%</button>
            </div>
            <input
              type="number"
              className="input"
              value={investAmount}
              onChange={(e) => setInvestAmount(e.target.value)}
              placeholder="Enter amount"
              min="1"
              max={state.player.cash}
            />
            <div className="modal-buttons">
              <button className="btn btn-primary" onClick={handleInvestSubmit}>Invest</button>
              <button className="btn btn-secondary" onClick={() => setShowInvestModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showJobModal && (
        <JobSelectionModal
          state={state}
          onSelectJob={(jobId) => {
            onChangeJob(jobId);
            setShowJobModal(false);
          }}
          onClose={() => setShowJobModal(false)}
        />
      )}

      {showRebalanceModal && (
        <RebalanceModal
          state={state}
          onRebalance={handleRebalance}
          onClose={() => setShowRebalanceModal(false)}
        />
      )}

      {showEventModal && currentEvent && (
        <EventModal
          event={currentEvent}
          state={state}
          onChoice={onEventChoice}
        />
      )}

      {showStartupCompletion && onStartupSell && onStartupKeep && (
        <StartupCompletionModal
          state={state}
          onSell={onStartupSell}
          onKeep={onStartupKeep}
        />
      )}
    </div>
  );
}
