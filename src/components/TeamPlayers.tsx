import * as React from 'react';
import { Component, FormEvent } from 'react';
import { Card, Form, Table } from 'react-bootstrap';

import { FantasyTeam, Player } from '../model';

interface TeamPlayersState {
  filteredPlayers: Player[];
  selectedTeamID: string;
}

interface TeamPlayersProps {
  teams: FantasyTeam[];
  players: Player[];
  // Pass an empty string to start with no team chosen
  initialTeamID?: string;
  onTeamChange?: (teamID: string) => void;
}

export class TeamPlayers extends Component<TeamPlayersProps, TeamPlayersState> {
  constructor(props: TeamPlayersProps) {
    super(props);

    this.state = {
      selectedTeamID: props.initialTeamID ?? '3',
      filteredPlayers: [],
    };
  }

  public handleSelectedTeamChange = (e: FormEvent<HTMLSelectElement>) => {
    const selectedTeamID = e.currentTarget.value;
    this.setState({ selectedTeamID });
    this.props.onTeamChange?.(selectedTeamID);
  };

  private updatePlayers = (): Player[] => {
    let filteredPlayers = this.props.players;
    const selectedTeamID = this.state.selectedTeamID;
    // Undrafted players have a blank team ID, so they would match "no team chosen"
    if (selectedTeamID === '') {
      return [];
    }
    filteredPlayers = filteredPlayers.filter((player) => {
      return player.fantasyteam_id.toString() === selectedTeamID;
    });
    const sortedPlayers = filteredPlayers.sort((a: Player, b: Player) => {
      return a.round - b.round;
    });
    return sortedPlayers;
  };

  public render() {
    let filteredPlayers = this.updatePlayers();
    let { teams } = this.props;

    if (teams === undefined) {
      teams = [];
    }

    const teamRows = teams.map((team, idx) => {
      return (
        <option key={team.id} value={team.id}>
          {team.name} ({team.owner})
        </option>
      );
    });

    if (filteredPlayers === undefined) {
      filteredPlayers = [];
    }

    const playerRows = filteredPlayers.map((player, idx) => {
      return (
        <tr key={player.id}>
          <td>
            {player.lastname}, {player.firstname}
            <br />
            (R {player.round}, P {player.pick})
          </td>
          <td>{player.position}</td>
          <td>{player.byeweek}</td>
        </tr>
      );
    });

    return (
      <Card>
        <Card.Header>
          <Form.Select
            aria-label="Team"
            value={this.state.selectedTeamID}
            onChange={this.handleSelectedTeamChange}
          >
            {this.state.selectedTeamID === '' && <option value="">Choose a team</option>}
            {teamRows}
          </Form.Select>
        </Card.Header>
        <Card.Body>
          <Table striped={true}>
            <thead>
              <tr>
                <th>Player</th>
                <th>Pos</th>
                <th>Bye</th>
              </tr>
            </thead>
            <tbody>{playerRows}</tbody>
          </Table>
        </Card.Body>
      </Card>
    );
  }
}
