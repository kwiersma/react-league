import { Player } from '../model';

import { PlayersFilter } from './PlayerFilter';

export function filterPlayers(players: Player[], playersFilter: PlayersFilter): Player[] {
  return players.filter((player) => {
    let lastNameMatch = true;
    if (playersFilter.lastname && playersFilter.lastname !== '') {
      lastNameMatch = player.lastname.toLowerCase().startsWith(playersFilter.lastname.toLowerCase());
    }

    let positionMatch = true;
    if (playersFilter.position && playersFilter.position !== '') {
      positionMatch = player.position === playersFilter.position;
    }

    let isAvailableMatch = true;
    if (playersFilter.isAvailable && playersFilter.isAvailable === 'drafted') {
      isAvailableMatch = player.fantasyteam !== '';
    } else if (playersFilter.isAvailable && playersFilter.isAvailable === 'available') {
      isAvailableMatch = player.fantasyteam === '';
    }

    return lastNameMatch && positionMatch && isAvailableMatch;
  });
}
