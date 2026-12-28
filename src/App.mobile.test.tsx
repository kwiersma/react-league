import { act, render, screen } from '@testing-library/react';
import * as React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vite-plus/test';

import { draftAPI } from './api';
import App from './App';
import { createPick, createPlayer, createTeamsList } from './test/factories';

const handlers: Record<string, (data?: any) => void> = {};

vi.mock('pusher-js', () => {
  const bind = (event: string, handler: (data?: any) => void) => {
    handlers[event] = handler;
  };
  class MockPusher {
    connection = { bind, unbind: () => {} };
    subscribe() {
      return { bind, unbind_all: () => {} };
    }
    unsubscribe() {}
  }
  return { default: MockPusher };
});

const picksFor = (pick: number) => [createPick({ pick }), createPick()];
const drafted = { fantasyteam: 'Team A', fantasyteam_id: 1, owner: 'Owner A' };

const renderApp = async (url: string, isPhone: boolean) => {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: isPhone && query.includes('max-width: 767.98px'),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as any,
  );
  window.history.pushState({}, '', url);
  await act(async () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
  });
};
const wakeUp = () => act(async () => void document.dispatchEvent(new Event('visibilitychange')));
const isPhoneLayout = () => screen.queryByRole('navigation', { name: 'Sections' }) !== null;

describe('App phone layout', () => {
  let getPlayers: any;
  let getPicks: any;

  beforeEach(() => {
    vi.spyOn(draftAPI, 'getFantasyTeams').mockResolvedValue(createTeamsList(2));
    getPlayers = vi.spyOn(draftAPI, 'getPlayers').mockResolvedValue([createPlayer({ lastname: 'Gibbs' })]);
    getPicks = vi.spyOn(draftAPI, 'getPicks').mockResolvedValue(picksFor(1));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is used on phones only', async () => {
    await renderApp('/draft2/players', true);
    expect(isPhoneLayout()).toBe(true);
  });

  it('is not used on desktop', async () => {
    await renderApp('/draft2/players', false);
    expect(isPhoneLayout()).toBe(false);
  });

  it.each(['istvmode', 'iseditmode'])('is not used with %s', async (param: string) => {
    await renderApp(`/draft2/players?${param}=1`, true);
    expect(isPhoneLayout()).toBe(false);
  });

  it('opens /draft2/teams on the rosters tab', async () => {
    await renderApp('/draft2/teams', true);
    expect(screen.getByRole('button', { name: 'Rosters' })).toHaveAttribute('aria-current', 'page');
  });

  it('catches up on missed picks when the page becomes visible', async () => {
    await renderApp('/draft2/players', true);
    expect(screen.getByText(/Gibbs/)).toBeInTheDocument();
    getPlayers.mockResolvedValue([createPlayer({ lastname: 'Gibbs', ...drafted })]);
    getPicks.mockResolvedValue(picksFor(2));
    await wakeUp();
    expect(getPlayers).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('link', { name: /Gibbs/ })).not.toBeInTheDocument();
    expect(screen.getByText('R1 P2')).toBeInTheDocument();
  });

  it('keeps the current data when a refresh fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await renderApp('/draft2/players', true);
    getPlayers.mockRejectedValue(new Error('offline'));
    await wakeUp();
    expect(screen.getByRole('link', { name: /Gibbs/ })).toBeInTheDocument();
  });

  it('refreshes on reconnect but not on the first connection', async () => {
    await renderApp('/draft2/players', true);
    await act(async () => handlers.connected());
    expect(getPicks).toHaveBeenCalledTimes(1);
    await act(async () => handlers.connected());
    expect(getPicks).toHaveBeenCalledTimes(2);
  });

  it('does not refresh on desktop', async () => {
    await renderApp('/draft2/players', false);
    await wakeUp();
    expect(getPicks).toHaveBeenCalledTimes(1);
  });

  it('applies a live pick, including the differently spelled team name', async () => {
    await renderApp('/draft2/players', true);
    await act(async () =>
      handlers.playerDrafted([
        { fantasyTeam: 'Lions', owner: 'Bob', round: 1, pick: 2 },
        { fantasyTeam: 'Bears', owner: 'Alice', round: '', pick: '' },
        { ...drafted, player_id: 1, player: 'Gibbs, John', round: 1, pick: 1, pickNo: 1 },
      ]),
    );
    expect(screen.getByText('Lions')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Gibbs/ })).not.toBeInTheDocument();
  });
});
