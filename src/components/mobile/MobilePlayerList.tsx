import * as React from 'react';
import { Component } from 'react';
import { Badge, Button, ButtonGroup, Form } from 'react-bootstrap';

import { Player } from '../../model';
import { PlayersFilter } from '../PlayerFilter';
import { filterPlayers } from '../playerFilters';

const PAGE_SIZE = 50;

const POSITIONS = [
  { value: '', label: 'All' },
  { value: 'QB', label: 'QB' },
  { value: 'RB', label: 'RB' },
  { value: 'WR', label: 'WR' },
  { value: 'TE', label: 'TE' },
  { value: 'K', label: 'K' },
  { value: 'DEF', label: 'Def' },
];

const STATUS_ABBREVIATIONS: Record<string, string> = {
  Questionable: 'Q',
  Doubtful: 'D',
  Out: 'O',
};

type SortBy = 'rank' | 'points';

interface MobilePlayerListProps {
  players: Player[];
}

interface MobilePlayerListState {
  playersFilter: PlayersFilter;
  sortBy: SortBy;
  visibleCount: number;
}

export class MobilePlayerList extends Component<MobilePlayerListProps, MobilePlayerListState> {
  constructor(props: MobilePlayerListProps) {
    super(props);

    this.state = {
      playersFilter: { ...new PlayersFilter(), isAvailable: 'available' },
      sortBy: 'rank',
      visibleCount: PAGE_SIZE,
    };
  }

  componentDidUpdate(prevProps: MobilePlayerListProps, prevState: MobilePlayerListState) {
    const { playersFilter, sortBy } = this.state;
    if (prevState.playersFilter !== playersFilter || prevState.sortBy !== sortBy) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  updateFilter(changes: Partial<PlayersFilter>) {
    this.setState((state) => ({
      playersFilter: { ...state.playersFilter, ...changes },
      visibleCount: PAGE_SIZE,
    }));
  }

  handleSort = (sortBy: SortBy) => {
    this.setState({ sortBy, visibleCount: PAGE_SIZE });
  };

  handleShowMore = () => {
    this.setState((state) => ({ visibleCount: state.visibleCount + PAGE_SIZE }));
  };

  getPlayers(): Player[] {
    const { playersFilter, sortBy } = this.state;
    // filterPlayers returns a new array, so sorting it leaves the shared list alone
    return filterPlayers(this.props.players, playersFilter).sort((a, b) =>
      sortBy === 'points' ? (b.points ?? 0) - (a.points ?? 0) : (a.rank ?? Infinity) - (b.rank ?? Infinity),
    );
  }

  renderFilters() {
    const { playersFilter, sortBy } = this.state;
    return (
      <div className="mobile-filters">
        <div className="d-flex gap-2">
          <Form.Control
            type="search"
            aria-label="Last name"
            placeholder="Last name"
            autoComplete="off"
            autoCorrect="off"
            value={playersFilter.lastname}
            onChange={(e) => this.updateFilter({ lastname: e.currentTarget.value })}
          />
          <ButtonGroup aria-label="Status">
            {[
              { value: 'available', label: 'Available' },
              { value: 'any', label: 'All' },
            ].map(({ value, label }) => (
              <Button
                key={value}
                variant="outline-secondary"
                active={playersFilter.isAvailable === value}
                aria-pressed={playersFilter.isAvailable === value}
                onClick={() => this.updateFilter({ isAvailable: value })}
              >
                {label}
              </Button>
            ))}
          </ButtonGroup>
        </div>
        <ButtonGroup aria-label="Position" className="d-flex">
          {POSITIONS.map(({ value, label }) => (
            <Button
              key={label}
              variant="outline-secondary"
              className="px-0"
              active={playersFilter.position === value}
              aria-pressed={playersFilter.position === value}
              onClick={() => this.updateFilter({ position: value })}
            >
              {label}
            </Button>
          ))}
        </ButtonGroup>
        <div className="mobile-sort" role="group" aria-label="Sort by">
          <button type="button" aria-pressed={sortBy === 'rank'} onClick={() => this.handleSort('rank')}>
            Rank
          </button>
          <button type="button" aria-pressed={sortBy === 'points'} onClick={() => this.handleSort('points')}>
            Pts
          </button>
        </div>
      </div>
    );
  }

  renderPlayer(player: Player) {
    const isDrafted = !!player.fantasyteam;
    const name = `${player.lastname}, ${player.firstname}`;
    return (
      <li key={player.id} className={isDrafted ? 'mobile-player mobile-player-drafted' : 'mobile-player'}>
        <span className="mobile-player-rank">{player.rank}</span>
        <div className="mobile-player-info">
          <div className="d-flex align-items-center gap-2">
            {player.url ? (
              <a
                href={player.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-player-name stretched-link text-truncate"
              >
                {name}
              </a>
            ) : (
              <span className="mobile-player-name text-truncate">{name}</span>
            )}
            {player.nfl_status && (
              <Badge bg="danger" title={player.nfl_status}>
                {STATUS_ABBREVIATIONS[player.nfl_status] ?? player.nfl_status}
              </Badge>
            )}
          </div>
          <div className="mobile-player-meta">
            {player.team} - {player.position} &middot; Bye {player.byeweek}
          </div>
          {isDrafted && (
            <div className="mobile-player-meta text-truncate">
              {player.pickNo ? `Pick ${player.pickNo}, ` : ''}
              {player.fantasyteam} ({player.owner})
            </div>
          )}
        </div>
        <span className="mobile-player-points">{player.points}</span>
      </li>
    );
  }

  render() {
    const players = this.getPlayers();
    const { visibleCount } = this.state;
    return (
      <>
        {this.renderFilters()}
        {this.props.players.length > 0 && players.length === 0 && (
          <p className="text-center text-secondary p-4">No players match these filters.</p>
        )}
        <ul className="list-unstyled mb-0" aria-label="Players">
          {players.slice(0, visibleCount).map((player) => this.renderPlayer(player))}
        </ul>
        {players.length > visibleCount && (
          <div className="p-3 d-grid">
            <Button variant="outline-secondary" onClick={this.handleShowMore}>
              Show more
            </Button>
          </div>
        )}
      </>
    );
  }
}
