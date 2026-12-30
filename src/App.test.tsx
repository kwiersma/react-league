import { render, screen } from '@testing-library/react';
import * as React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vite-plus/test';

import { draftAPI } from './api';
import App from './App';

vi.mock('pusher-js', () => {
  class MockPusher {
    subscribe() {
      return { bind: () => {}, unbind_all: () => {} };
    }
    unsubscribe() {}
  }
  return { default: MockPusher };
});

const returnEmptyArray = () => Promise.resolve([]);

describe('should render app', () => {
  const teamsMock = vi.spyOn(draftAPI, 'getFantasyTeams');
  const playersMock = vi.spyOn(draftAPI, 'getPlayers');
  const picksMock = vi.spyOn(draftAPI, 'getPicks');

  teamsMock.mockImplementation(returnEmptyArray);
  playersMock.mockImplementation(returnEmptyArray);
  picksMock.mockImplementation(returnEmptyArray);

  it('should render headline', async () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );

    const navbar = screen.getByText('Ghetto League 2026');
    expect(navbar).toBeInTheDocument();
  });

  it('should ping the server every 2 minutes until unmounted', () => {
    vi.useFakeTimers();
    const keepAliveMock = vi.spyOn(draftAPI, 'keepAlive').mockImplementation(() => {});

    const { unmount } = render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );

    vi.advanceTimersByTime(2 * 60 * 1000 - 1);
    expect(keepAliveMock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(keepAliveMock).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2 * 60 * 1000);
    expect(keepAliveMock).toHaveBeenCalledTimes(2);

    unmount();
    vi.advanceTimersByTime(2 * 60 * 1000);
    expect(keepAliveMock).toHaveBeenCalledTimes(2);

    keepAliveMock.mockRestore();
    vi.useRealTimers();
  });
});
