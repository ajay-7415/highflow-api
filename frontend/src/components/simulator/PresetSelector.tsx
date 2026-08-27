import React from 'react';
import type { ScenarioKey } from '../../types';

interface PresetSelectorProps {
  currentPreset: ScenarioKey;
  onSelectPreset: (key: ScenarioKey) => void;
}

export const PresetSelector: React.FC<PresetSelectorProps> = React.memo(
  ({ currentPreset, onSelectPreset }) => {
    return (
      <div className="form-group">
        <label>Select Scenario Preset:</label>
        <div className="preset-selector">
          <button
            type="button"
            className={`preset-pill ${currentPreset === 'lead-enrichment' ? 'active' : ''}`}
            onClick={() => onSelectPreset('lead-enrichment')}
          >
            🤖 AI Lead Scoring
          </button>
          <button
            type="button"
            className={`preset-pill ${currentPreset === 'missed-call' ? 'active' : ''}`}
            onClick={() => onSelectPreset('missed-call')}
          >
            📞 Missed Call Auto-SMS
          </button>
          <button
            type="button"
            className={`preset-pill ${currentPreset === 'stripe-won' ? 'active' : ''}`}
            onClick={() => onSelectPreset('stripe-won')}
          >
            💳 Stripe Payment Won
          </button>
          <button
            type="button"
            className={`preset-pill ${currentPreset === 'appointment' ? 'active' : ''}`}
            onClick={() => onSelectPreset('appointment')}
          >
            📅 Appointment Booking
          </button>
        </div>
      </div>
    );
  },
);

PresetSelector.displayName = 'PresetSelector';
