import * as React from 'react';
import { Component } from 'react';

import { Pick } from '../../model';
import { Timer } from '../Picks';

interface MobileDraftStatusProps {
  picks: Pick[];
}

export class MobileDraftStatus extends Component<MobileDraftStatusProps, object> {
  render() {
    const [current, onDeck, lastPick] = this.props.picks;

    if (!current) {
      return <header className="mobile-status">Waiting for draft data&hellip;</header>;
    }

    // The clock starts when the previous pick was made
    const clockStart = lastPick?.picktime ? new Date(lastPick.picktime).getTime() : NaN;

    return (
      <header className="mobile-status">
        <div className="mobile-status-line">
          <span className="mobile-status-label">On the clock</span>
          {!Number.isNaN(clockStart) && <Timer startTime={clockStart} maxMinutes={60} />}
        </div>
        <div className="mobile-status-line mobile-status-current">
          <span className="text-truncate">{current.fantasyteam}</span>
          <span className="flex-shrink-0">({current.owner})</span>
          <span className="mobile-status-pick">
            R{current.round} P{current.pick}
          </span>
        </div>
        {onDeck && (
          <div className="text-truncate">
            On deck: {onDeck.fantasyteam} ({onDeck.owner})
          </div>
        )}
      </header>
    );
  }
}
