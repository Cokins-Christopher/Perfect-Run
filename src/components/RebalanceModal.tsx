import React, { useState } from 'react';
import { GameState } from '../types/game';

interface RebalanceModalProps {
  state: GameState;
  onRebalance: (allocations: { index: number; spec: number; bond: number }) => void;
  onClose: () => void;
}

export function RebalanceModal({ state, onRebalance, onClose }: RebalanceModalProps) {
  const totalPortfolio = state.portfolio.indexValue + state.portfolio.specValue + state.portfolio.bondValue;
  
  const currentIndexPct = totalPortfolio > 0 ? (state.portfolio.indexValue / totalPortfolio) * 100 : 0;
  const currentSpecPct = totalPortfolio > 0 ? (state.portfolio.specValue / totalPortfolio) * 100 : 0;
  const currentBondPct = totalPortfolio > 0 ? (state.portfolio.bondValue / totalPortfolio) * 100 : 0;
  
  const [indexPct, setIndexPct] = useState(currentIndexPct);
  const [specPct, setSpecPct] = useState(currentSpecPct);
  const [bondPct, setBondPct] = useState(currentBondPct);

  const handleSliderChange = (asset: 'index' | 'spec' | 'bond', value: number) => {
    const remaining = 100 - value;
    const otherAssets = asset === 'index' 
      ? { spec: specPct, bond: bondPct }
      : asset === 'spec'
      ? { index: indexPct, bond: bondPct }
      : { index: indexPct, spec: specPct };
    
    const otherTotal = Object.values(otherAssets).reduce((a, b) => a + b, 0);
    
    if (otherTotal > 0) {
      const scale = remaining / otherTotal;
      if (asset === 'index') {
        setIndexPct(value);
        setSpecPct(specPct * scale);
        setBondPct(bondPct * scale);
      } else if (asset === 'spec') {
        setSpecPct(value);
        setIndexPct(indexPct * scale);
        setBondPct(bondPct * scale);
      } else {
        setBondPct(value);
        setIndexPct(indexPct * scale);
        setSpecPct(specPct * scale);
      }
    } else {
      if (asset === 'index') {
        setIndexPct(value);
        setSpecPct(remaining / 2);
        setBondPct(remaining / 2);
      } else if (asset === 'spec') {
        setSpecPct(value);
        setIndexPct(remaining / 2);
        setBondPct(remaining / 2);
      } else {
        setBondPct(value);
        setIndexPct(remaining / 2);
        setSpecPct(remaining / 2);
      }
    }
  };

  const total = indexPct + specPct + bondPct;
  const isValid = Math.abs(total - 100) < 0.01;

  const handleSubmit = () => {
    if (isValid) {
      onRebalance({
        index: Math.round(indexPct * 10) / 10,
        spec: Math.round(specPct * 10) / 10,
        bond: Math.round(bondPct * 10) / 10,
      });
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal rebalance-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Rebalance Portfolio</h2>
        <p>Total Portfolio Value: ${totalPortfolio.toFixed(2)}</p>
        <p className="fee-note">Transaction fee: 0.2% (${(totalPortfolio * 0.002).toFixed(2)})</p>
        
        <div className="rebalance-sliders">
          <div className="slider-group">
            <label>
              Index: {indexPct.toFixed(1)}%
              <span className="risk-label low-risk">Low Risk</span>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={indexPct}
              onChange={(e) => handleSliderChange('index', parseFloat(e.target.value))}
            />
          </div>
          
          <div className="slider-group">
            <label>
              Spec: {specPct.toFixed(1)}%
              <span className="risk-label high-risk">High Risk</span>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={specPct}
              onChange={(e) => handleSliderChange('spec', parseFloat(e.target.value))}
            />
          </div>
          
          <div className="slider-group">
            <label>
              Bond: {bondPct.toFixed(1)}%
              <span className="risk-label low-risk">Low Risk</span>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={bondPct}
              onChange={(e) => handleSliderChange('bond', parseFloat(e.target.value))}
            />
          </div>
        </div>
        
        <div className="total-display">
          Total: {total.toFixed(1)}% {!isValid && <span className="error">(Must equal 100%)</span>}
        </div>
        
        <div className="modal-buttons">
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!isValid}
          >
            Rebalance
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

