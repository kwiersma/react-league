import { fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, it, expect } from 'vite-plus/test';

import { createPick, createPlayer, createTeamsList } from '../../test/factories';

import { MobileLayout } from './MobileLayout';

const teams = createTeamsList(3);
const drafted = { fantasyteam: 'Team B', fantasyteam_id: 2, owner: 'Owner B' };
const players = [
  createPlayer({ id: 1, lastname: 'Keeper', ...drafted, round: 0, pickNo: 0 }),
  createPlayer({ id: 2, lastname: 'First', ...drafted, round: 1, pickNo: 1 }),
  createPlayer({ id: 3, lastname: 'Second', ...drafted, round: 1, pickNo: 2 }),
  createPlayer({ id: 5, lastname: 'Third', ...drafted, round: 1, pickNo: 3 }),
  createPlayer({ id: 6, lastname: 'Fourth', ...drafted, round: 1, pickNo: 4 }),
  createPlayer({ id: 4, lastname: 'Undrafted', fantasyteam_id: '' as any }),
];
const picks = [createPick(), createPick()];

const renderLayout = (props = {}) =>
  render(<MobileLayout teams={teams} players={players} picks={picks} {...props} />);
const openTab = (name: string) =>
  fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name }));

describe('MobileLayout', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('opens on players and shows one tab at a time', () => {
    renderLayout();
    expect(screen.getByRole('region', { name: 'Players tab' })).toBeVisible();
    openTab('Draft');
    expect(screen.queryByRole('region', { name: 'Players tab' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Draft tab' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Draft' })).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the search when switching tabs', () => {
    renderLayout();
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'und' } });
    openTab('Rosters');
    openTab('Players');
    expect(screen.getByLabelText('Last name')).toHaveValue('und');
  });

  it('starts with no team chosen and does not list undrafted players', () => {
    renderLayout({ initialTab: 'rosters' });
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveValue('');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(1);
  });

  it('remembers the chosen team', () => {
    const { unmount } = renderLayout({ initialTab: 'rosters' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Team' }), { target: { value: '2' } });
    unmount();
    renderLayout({ initialTab: 'rosters' });
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveValue('2');
    expect(within(screen.getByRole('table')).getByText(/First/)).toBeInTheDocument();
  });

  it('ignores a remembered team that no longer exists', () => {
    localStorage.setItem('mobileRosterTeamID', '99');
    renderLayout({ initialTab: 'rosters' });
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveValue('');
  });

  it('leaves keepers out of recent picks', () => {
    renderLayout({ initialTab: 'draft', players: players.slice(0, 2) });
    const rows = within(screen.getByRole('list', { name: 'Recent picks' })).getAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('1. First');
  });

  it('lists the last 3 picks, newest first', () => {
    renderLayout({ initialTab: 'draft' });
    const rows = within(screen.getByRole('list', { name: 'Recent picks' })).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('4. Fourth'),
      expect.stringContaining('3. Third'),
      expect.stringContaining('2. Second'),
    ]);
  });
});
