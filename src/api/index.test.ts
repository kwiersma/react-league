import { afterEach, describe, it, expect, vi } from 'vite-plus/test';

import { draftAPI, normalizePicks } from './index';

const mockFetch = (body: any) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, json: () => Promise.resolve(body) }));

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizePicks fills in the team name from either spelling', () => {
    const picks = normalizePicks([{ fantasyTeam: 'Bears' }, { fantasyteam: 'Lions' }, {}]);
    expect(picks.map((pick) => pick.fantasyteam)).toEqual(['Bears', 'Lions', '']);
  });

  it('caches players until a refresh, and keeps the cache when a refresh fails', async () => {
    mockFetch([{ id: 1 }]);
    await draftAPI.getPlayers();
    mockFetch([{ id: 2 }]);
    expect(await draftAPI.getPlayers()).toEqual([{ id: 1 }]);
    expect(await draftAPI.getPlayers(true)).toEqual([{ id: 2 }]);
    mockFetch({ detail: 'error' });
    await expect(draftAPI.getPlayers(true)).rejects.toThrow('Unexpected response');
    expect(await draftAPI.getPlayers()).toEqual([{ id: 2 }]);
  });
});
