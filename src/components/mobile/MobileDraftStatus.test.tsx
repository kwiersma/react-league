import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vite-plus/test';

import { createPick } from '../../test/factories';

import { MobileDraftStatus } from './MobileDraftStatus';

const upcoming = [
  createPick({ fantasyteam: 'Bears', owner: 'Alice', round: 3, pick: 5 }),
  createPick({ fantasyteam: 'Lions', owner: 'Bob', round: '' as any, pick: '' as any }),
];

describe('MobileDraftStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows a waiting message without picks', () => {
    render(<MobileDraftStatus picks={[]} />);
    expect(screen.getByText(/Waiting for draft data/)).toBeInTheDocument();
  });

  it('shows who is on the clock and on deck, with no timer before the first pick', () => {
    const { container } = render(<MobileDraftStatus picks={upcoming} />);
    expect(screen.getByText('Bears')).toBeInTheDocument();
    expect(screen.getByText('(Alice)')).toBeInTheDocument();
    expect(screen.getByText('R3 P5')).toBeInTheDocument();
    expect(screen.getByText('On deck: Lions (Bob)')).toBeInTheDocument();
    expect(container.querySelector('#pickClock')).toBeNull();
  });

  it('counts from the last pick', () => {
    render(<MobileDraftStatus picks={[...upcoming, createPick({ picktime: '2026-09-01T11:58:18Z' })]} />);
    expect(screen.getByText('1:42')).toBeInTheDocument();
  });

  it('caps the timer at an hour', () => {
    render(<MobileDraftStatus picks={[...upcoming, createPick({ picktime: '2026-08-01T12:00:00Z' })]} />);
    expect(screen.getByText('60:00+')).toBeInTheDocument();
  });
});
