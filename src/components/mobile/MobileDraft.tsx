import * as React from 'react';
import { Component } from 'react';
import { ListGroup } from 'react-bootstrap';

import { FantasyTeam, Pick, Player } from '../../model';
import { DraftOrder } from '../DraftOrder';

const RECENT_PICKS = 3;

interface MobileDraftProps {
  teams: FantasyTeam[];
  players: Player[];
  picks: Pick[];
}

export class MobileDraft extends Component<MobileDraftProps, object> {
  getRecentPicks(): Player[] {
    // Round 0 holds keepers, which were not picked during the draft
    return this.props.players
      .filter((player) => player.fantasyteam && player.round > 0)
      .sort((a, b) => b.pickNo - a.pickNo)
      .slice(0, RECENT_PICKS);
  }

  render() {
    const { teams, picks } = this.props;
    const recentPicks = this.getRecentPicks();
    return (
      <div className="p-3">
        <h2 className="h5">Recent picks</h2>
        {recentPicks.length === 0 ? (
          <p className="text-secondary">No picks yet.</p>
        ) : (
          <ListGroup as="ol" aria-label="Recent picks" className="mb-4">
            {recentPicks.map((player) => (
              <ListGroup.Item as="li" key={player.id}>
                <strong>
                  {player.pickNo}. {player.lastname}, {player.firstname}
                </strong>{' '}
                <span className="text-secondary">
                  {player.team} - {player.position}
                </span>
                <div className="text-truncate">
                  {player.fantasyteam} ({player.owner})
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
        <h2 className="h5">Upcoming</h2>
        <DraftOrder teams={teams} picks={picks} />
      </div>
    );
  }
}
