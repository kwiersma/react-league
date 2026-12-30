import { FantasyTeam, Player, Pick } from '../model';

const baseUrl = '';
let teams: FantasyTeam[];
let players: Player[];

const getFantasyTeams = (): Promise<FantasyTeam[]> => {
  const teamsUrl = baseUrl + '/api2/teams';
  if (teams) {
    return new Promise<FantasyTeam[]>((resolve) => {
      return resolve(teams);
    });
  } else {
    return fetch(teamsUrl, { credentials: 'include' })
      .then((response) => {
        if (response.status === 404) {
          return null;
        }
        return response.json();
      })
      .then((response: any): FantasyTeam[] => {
        teams = response as FantasyTeam[];
        console.log('teams fetched', teams);
        return teams;
      });
  }
};

// The API spells the team name `fantasyTeam` for upcoming picks but `fantasyteam` for completed ones.
export const normalizePicks = (picks: any): Pick[] => {
  if (!Array.isArray(picks)) {
    return picks;
  }
  return picks.map((pick) => ({ ...pick, fantasyteam: pick.fantasyteam ?? pick.fantasyTeam ?? '' }));
};

const getPlayers = (forceRefresh = false): Promise<Player[]> => {
  const playersUrl = baseUrl + '/api2/players';
  if (players && !forceRefresh) {
    return new Promise<Player[]>((resolve) => {
      return resolve(players);
    });
  } else {
    return fetch(playersUrl, { credentials: 'include' })
      .then((response) => {
        if (response.status === 404) {
          return null;
        }
        return response.json();
      })
      .then((response: any): Player[] => {
        // Never replace good cached data with an error response
        if (forceRefresh && !Array.isArray(response)) {
          throw new Error('Unexpected response when refreshing players');
        }
        players = response as Player[];
        console.log('players fetched', players.length);
        return players;
      });
  }
};

const getPicks = (): Promise<Pick[]> => {
  const picksUrl = baseUrl + '/api2/picks';

  return fetch(picksUrl, { credentials: 'include' })
    .then((response) => {
      if (response.status === 404) {
        return null;
      }
      return response.json();
    })
    .then((response: any): Pick[] => {
      const picks = normalizePicks(response);
      console.log('picks fetched', picks);
      return picks;
    });
};

const savePlayer = (selectedPlayer: Player, currentRound: number, currentPick: number) => {
  const data = {
    id: selectedPlayer.id,
    fantasyteam_id: selectedPlayer.fantasyteam_id,
    round: currentRound,
    pick: currentPick,
  };
  void fetch('/api2/player', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  }).then((data) => {
    console.log('save player success!', data);
  });
};

const keepAlive = () => {
  // Stops the free Render instance from spinning down while the app is open
  fetch(baseUrl + '/hello/', { cache: 'no-store' }).catch((error) => {
    console.warn('keep alive failed', error);
  });
};

export const draftAPI = {
  getFantasyTeams,
  getPlayers,
  getPicks,
  savePlayer,
  keepAlive,
};
