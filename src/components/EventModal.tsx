import React from 'react';
import { GameState } from '../types/game';
import { EventDefinition } from '../data/events';

interface EventModalProps {
  event: EventDefinition;
  state: GameState;
  onChoice: (choiceId: string) => void;
}

export function EventModal({ event, state, onChoice }: EventModalProps) {
  const description = typeof event.description === 'function' 
    ? event.description(state) 
    : event.description;

  return (
    <div className="modal-overlay">
      <div className="modal event-modal">
        <h2>{event.title}</h2>
        <p className="event-description">{description}</p>
        <div className="event-choices">
          {event.choices.map((choice) => (
            <button
              key={choice.id}
              className="btn btn-primary event-choice-btn"
              onClick={() => onChoice(choice.id)}
            >
              {choice.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

