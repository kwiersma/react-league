import { fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { describe, it, expect, vi } from 'vite-plus/test';

import { createPlayer } from '../../test/factories';

import { MobilePlayerList } from './MobilePlayerList';

// The API sends null and blank values for undrafted players
const undrafted: any = { fantasyteam: '', fantasyteam_id: '', owner: '', round: null, pickNo: null };

const players = [
  createPlayer({ ...undrafted, id: 1, lastname: 'Chase', position: 'WR', rank: 3, points: 259 }),
  createPlayer({ ...undrafted, id: 2, lastname: 'Allen', position: 'QB', rank: 9, points: 380 }),
  createPlayer({ ...undrafted, id: 3, lastname: 'Robinson', position: 'RB', rank: 2, points: 330 }),
  createPlayer({
    id: 4,
    lastname: 'Gibbs',
    position: 'RB',
    rank: 1,
    points: 334,
    fantasyteam: 'Bears',
    owner: 'Alice',
    pickNo: 1,
  }),
];

const names = () => screen.getAllByRole('link').map((link) => link.textContent?.split(',')[0]);

describe('MobilePlayerList', () => {
  it('shows available players by rank by default', () => {
    render(<MobilePlayerList players={players} />);
    expect(names()).toEqual(['Robinson', 'Chase', 'Allen']);
  });

  it('links only the player name, so tapping the rest of a row does nothing', () => {
    render(<MobilePlayerList players={players.slice(0, 1)} />);
    const link = screen.getByRole('link');
    expect(link).toHaveTextContent(/^Chase, John$/);
    expect(link).not.toHaveClass('stretched-link');
  });

  it('includes drafted players with their pick and team when All is chosen', () => {
    render(<MobilePlayerList players={players} />);
    fireEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByText('All'));
    expect(names()).toEqual(['Gibbs', 'Robinson', 'Chase', 'Allen']);
    expect(screen.getByText('Pick 1, Bears (Alice)')).toBeInTheDocument();
  });

  it('filters by position and last name together', () => {
    render(<MobilePlayerList players={players} />);
    fireEvent.click(screen.getByRole('button', { name: 'RB' }));
    expect(names()).toEqual(['Robinson']);
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'ch' } });
    expect(screen.getByText('No players match these filters.')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('group', { name: 'Position' })).getByText('All'));
    expect(names()).toEqual(['Chase']);
  });

  it('sorts by points, highest first', () => {
    render(<MobilePlayerList players={players} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pts' }));
    expect(names()).toEqual(['Allen', 'Robinson', 'Chase']);
  });

  it('returns to the top when the filter or sort changes', () => {
    render(<MobilePlayerList players={players} />);
    const scrollTo = vi.mocked(window.scrollTo).mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'WR' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pts' }));
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });

  it('abbreviates common injury statuses, shows others as they are, and omits null', () => {
    const { container } = render(
      <MobilePlayerList
        players={[
          createPlayer({ id: 1, nfl_status: 'Questionable' }),
          createPlayer({ id: 2, nfl_status: 'Exempt List' }),
          createPlayer({ id: 3, nfl_status: null as any }),
        ]}
      />,
    );
    expect(screen.getByText('Q')).toHaveAttribute('title', 'Questionable');
    expect(screen.getByText('Exempt List')).toBeInTheDocument();
    expect(container.querySelectorAll('.badge')).toHaveLength(2);
  });

  it('shows 50 players at a time', () => {
    const many = Array.from({ length: 60 }, (_, i) => createPlayer({ id: i + 1, rank: i + 1 }));
    render(<MobilePlayerList players={many} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(50);
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(60);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });
});
