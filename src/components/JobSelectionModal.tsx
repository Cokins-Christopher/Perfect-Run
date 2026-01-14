import React from 'react';
import { GameState } from '../types/game';
import { jobs, checkJobRequirements } from '../data/jobs';

interface JobSelectionModalProps {
  state: GameState;
  onSelectJob: (jobId: string) => void;
  onClose: () => void;
}

export function JobSelectionModal({ state, onSelectJob, onClose }: JobSelectionModalProps) {
  const currentJob = jobs.find(j => j.id === state.career.currentJobId);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal job-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Change Job</h2>
        <p className="current-job">Current: {currentJob?.name || 'None'}</p>
        
        <div className="jobs-list">
          {jobs.map((job) => {
            const isUnlocked = state.career.unlockedJobs.includes(job.id);
            const meetsRequirements = checkJobRequirements(state, job);
            const isCurrent = job.id === state.career.currentJobId;
            
            return (
              <div
                key={job.id}
                className={`job-item ${isCurrent ? 'current' : ''} ${!isUnlocked ? 'locked' : ''}`}
              >
                <div className="job-header">
                  <h3>{job.name}</h3>
                  {isCurrent && <span className="badge">Current</span>}
                  {!isUnlocked && <span className="badge locked-badge">Locked</span>}
                </div>
                <p className="job-description">{job.description}</p>
                
                {!meetsRequirements && (
                  <div className="job-requirements">
                    <strong>Requirements:</strong>
                    <ul>
                      {job.requirements.finance !== undefined && (
                        <li>Finance: {job.requirements.finance} (you have {state.player.skills.finance})</li>
                      )}
                      {job.requirements.sales !== undefined && (
                        <li>Sales: {job.requirements.sales} (you have {state.player.skills.sales})</li>
                      )}
                      {job.requirements.tech !== undefined && (
                        <li>Tech: {job.requirements.tech} (you have {state.player.skills.tech})</li>
                      )}
                      {job.requirements.reputation !== undefined && (
                        <li>Reputation: {job.requirements.reputation} (you have {state.player.reputation})</li>
                      )}
                    </ul>
                  </div>
                )}
                
                <div className="job-stats">
                  <span>Pay: ${job.payout.type === 'flat' ? job.payout.flatAmount : 'Variable'}</span>
                  <span>Energy: -{job.energyCost}</span>
                  <span>Stress: +{job.stressGain}</span>
                </div>
                
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    if (isUnlocked && !isCurrent) {
                      onSelectJob(job.id);
                    }
                  }}
                  disabled={!isUnlocked || isCurrent}
                >
                  {isCurrent ? 'Current Job' : isUnlocked ? 'Select' : 'Locked'}
                </button>
              </div>
            );
          })}
        </div>
        
        <button className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

