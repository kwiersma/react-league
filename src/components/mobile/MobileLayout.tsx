import * as React from 'react';
import { Component } from 'react';

import { FantasyTeam, Pick, Player } from '../../model';
import { TeamPlayers } from '../TeamPlayers';

import { MobileDraft } from './MobileDraft';
import { MobileDraftStatus } from './MobileDraftStatus';
import { MobilePlayerList } from './MobilePlayerList';

export type MobileTab = 'players' | 'rosters' | 'draft';

const TABS: { id: MobileTab; label: string }[] = [
  { id: 'players', label: 'Players' },
  { id: 'rosters', label: 'Rosters' },
  { id: 'draft', label: 'Draft' },
];

const TEAM_STORAGE_KEY = 'mobileRosterTeamID';

interface MobileLayoutProps {
  teams: FantasyTeam[];
  players: Player[];
  picks: Pick[];
  initialTab?: MobileTab;
}

interface MobileLayoutState {
  activeTab: MobileTab;
}

export class MobileLayout extends Component<MobileLayoutProps, MobileLayoutState> {
  scrollPositions: Partial<Record<MobileTab, number>> = {};

  constructor(props: MobileLayoutProps) {
    super(props);

    this.state = { activeTab: props.initialTab ?? 'players' };
  }

  componentDidUpdate(prevProps: MobileLayoutProps, prevState: MobileLayoutState) {
    if (prevState.activeTab !== this.state.activeTab) {
      // Bootstrap turns on smooth scrolling, which would animate through the list
      window.scrollTo({ top: this.scrollPositions[this.state.activeTab] ?? 0, behavior: 'instant' });
    }
  }

  handleTabClick = (activeTab: MobileTab) => {
    this.scrollPositions[this.state.activeTab] = window.scrollY;
    this.setState({ activeTab });
  };

  // Storage can be unavailable, e.g. when cookies are blocked
  readSavedTeamID(): string {
    try {
      const teamID = localStorage.getItem(TEAM_STORAGE_KEY) ?? '';
      return this.props.teams.some((team) => team.id.toString() === teamID) ? teamID : '';
    } catch {
      return '';
    }
  }

  saveTeamID = (teamID: string) => {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, teamID);
    } catch {
      // The team just won't be remembered
    }
  };

  render() {
    const { teams, players, picks } = this.props;
    const { activeTab } = this.state;

    // Every tab stays mounted so its search, team and list length survive switching
    return (
      <div className="mobile-layout">
        <MobileDraftStatus picks={picks} />
        <main>
          <section hidden={activeTab !== 'players'} aria-label="Players tab">
            <MobilePlayerList players={players} />
          </section>
          <section hidden={activeTab !== 'rosters'} aria-label="Rosters tab" className="p-3">
            {teams.length > 0 && (
              <TeamPlayers
                teams={teams}
                players={players}
                initialTeamID={this.readSavedTeamID()}
                onTeamChange={this.saveTeamID}
              />
            )}
          </section>
          <section hidden={activeTab !== 'draft'} aria-label="Draft tab">
            <MobileDraft teams={teams} players={players} picks={picks} />
          </section>
        </main>
        <nav className="mobile-tabs" aria-label="Sections">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => this.handleTabClick(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
    );
  }
}
