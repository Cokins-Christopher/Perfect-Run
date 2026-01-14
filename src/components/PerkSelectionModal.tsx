import React, { useState } from 'react';
import { PlayerProfile } from '../types/profile';
import { getUnlockedPerks, getPerkById } from '../data/perks';

interface PerkSelectionModalProps {
  profile: PlayerProfile;
  onConfirm: (perkIds: string[]) => void;
  onSkip: () => void;
}

export function PerkSelectionModal({ profile, onConfirm, onSkip }: PerkSelectionModalProps) {
  const [selectedPerks, setSelectedPerks] = useState<string[]>([]);
  const availablePerks = getUnlockedPerks(profile);

  const togglePerk = (perkId: string) => {
    if (selectedPerks.includes(perkId)) {
      setSelectedPerks(selectedPerks.filter(id => id !== perkId));
    } else if (selectedPerks.length < 3) {
      setSelectedPerks([...selectedPerks, perkId]);
    }
  };

  const perkTrees = ['investor', 'hustler', 'builder', 'grinder', 'survival'] as const;

  return (
    <div className="modal-overlay">
      <div className="modal perk-selection-modal">
        <h2>Select Perks</h2>
        <p className="perk-info">
          You have {profile.perkPoints} perk points. Select up to 3 perks for this run.
        </p>
        <p className="selected-count">
          Selected: {selectedPerks.length}/3
        </p>

        <div className="perks-by-tree">
          {perkTrees.map(tree => {
            const treePerks = availablePerks.filter(p => p.tree === tree);
            if (treePerks.length === 0) return null;

            return (
              <div key={tree} className="perk-tree">
                <h3 className={`tree-header tree-${tree}`}>
                  {tree.charAt(0).toUpperCase() + tree.slice(1)} Tree
                </h3>
                <div className="perks-grid">
                  {treePerks.map(perk => {
                    const isSelected = selectedPerks.includes(perk.id);
                    const isUnlocked = profile.unlockedPerks.includes(perk.id);
                    
                    return (
                      <div
                        key={perk.id}
                        className={`perk-card ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`}
                        onClick={() => isUnlocked && togglePerk(perk.id)}
                      >
                        <div className="perk-header">
                          <h4>{perk.name}</h4>
                          {!isUnlocked && <span className="lock-badge">Locked</span>}
                        </div>
                        <p className="perk-description">{perk.description}</p>
                        {isSelected && <div className="selected-indicator">✓</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="modal-buttons">
          <button
            className="btn btn-primary"
            onClick={() => onConfirm(selectedPerks)}
            disabled={selectedPerks.length === 0}
          >
            Confirm ({selectedPerks.length}/3)
          </button>
          <button className="btn btn-secondary" onClick={onSkip}>
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

