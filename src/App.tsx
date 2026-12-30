import Pusher, { Channel } from 'pusher-js';
import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { ToastContainer, toast } from 'react-toastify';

import { draftAPI, normalizePicks } from './api';
import { MobileLayout } from './components/mobile/MobileLayout';
import { Navigation } from './components/Navigation';
import { Picks } from './components/Picks';
import { Players } from './components/Players';
import { Teams } from './components/Teams';
import { FantasyTeam, Pick, Player } from './model';
import 'react-toastify/dist/ReactToastify.css';

// Narrow screens, plus phones held in landscape
const MOBILE_QUERY = '(max-width: 767.98px), (max-height: 500px) and (pointer: coarse)';

interface State {
  teams: FantasyTeam[];
  players: Player[];
  picks: Pick[];
  showPickbar: boolean;
  isMobile: boolean;
}

const KEEP_ALIVE_MS = 2 * 60 * 1000;

class App extends React.Component<object, State> {
  currentPick = 0;
  pusher: Pusher | undefined;
  channel: Channel | undefined;
  keepAliveTimer: number | undefined;
  mobileQuery: MediaQueryList | undefined;
  // TV mode and pick entry always use the full layout
  forceFullLayout = false;
  hasConnected = false;
  refreshSeq = 0;
  isRefreshing = false;

  constructor(props: object) {
    super(props);

    const params = new URLSearchParams(window.location.search);
    this.forceFullLayout = params.get('istvmode') === '1' || params.get('iseditmode') === '1';
    this.mobileQuery = window.matchMedia?.(MOBILE_QUERY);

    this.state = {
      teams: [],
      players: [],
      picks: [],
      showPickbar: false,
      isMobile: this.computeIsMobile(),
    };
  }

  computeIsMobile(): boolean {
    return !this.forceFullLayout && !!this.mobileQuery?.matches;
  }

  handleMobileQueryChange = () => {
    this.setState({ isMobile: this.computeIsMobile() });
  };

  handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      this.refreshDraft();
    }
  };

  handlePusherConnected = () => {
    // The first connection happens during the initial load, which fetches everything anyway
    if (this.hasConnected) {
      this.refreshDraft();
    }
    this.hasConnected = true;
  };

  // Phones suspend the page while locked, so pick notifications can be missed. Only the phone layout
  // refreshes: new picks would reset the team chosen in a pick entry dialog that is open.
  refreshDraft() {
    if (!this.state.isMobile) {
      return;
    }
    const seq = ++this.refreshSeq;
    this.isRefreshing = true;
    Promise.all([draftAPI.getPicks(), draftAPI.getPlayers(true)])
      .then(([picks, players]) => {
        if (seq !== this.refreshSeq) {
          return; // A newer refresh has taken over
        }
        this.isRefreshing = false;
        if (Array.isArray(picks) && Array.isArray(players)) {
          // Pick numbers repeat each round, so make sure the next notification is processed
          this.currentPick = 0;
          this.setState({ picks, players });
        }
      })
      .catch((error) => {
        if (seq === this.refreshSeq) {
          this.isRefreshing = false;
        }
        console.warn('draft refresh failed, keeping current data', error);
      });
  }

  public componentDidMount() {
    this.keepAliveTimer = window.setInterval(draftAPI.keepAlive, KEEP_ALIVE_MS);

    this.mobileQuery?.addEventListener('change', this.handleMobileQueryChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    void draftAPI.getFantasyTeams().then((teams: FantasyTeam[]) => {
      this.setState({ teams });
    });
    void draftAPI.getPlayers().then((players: Player[]) => {
      this.setState({ players });
    });
    void draftAPI.getPicks().then((picks: Pick[]) => {
      this.setState({ picks });
    });

    this.pusher = new Pusher('1c799ff10581875222b7', { cluster: 'mt1' });
    this.pusher.connection?.bind('connected', this.handlePusherConnected);
    this.channel = this.pusher.subscribe('draftedPlayers');
    this.channel.bind('playerDrafted', (data: any) => {
      console.log('playerDrafted notification received', data);
      toast.success(data[2].player + ' was picked by ' + data[2].owner);
      this.setState({ showPickbar: false, picks: normalizePicks(data) }, () => {
        this.processPicks();
        if (this.isRefreshing) {
          // The refresh in progress may predate this pick
          this.refreshDraft();
        }
      });
    });
  }

  componentWillUnmount() {
    window.clearInterval(this.keepAliveTimer);
    this.mobileQuery?.removeEventListener('change', this.handleMobileQueryChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.refreshSeq++; // Ignore any refresh still in progress
    if (this.channel) {
      this.channel.unbind_all();
    }
    if (this.pusher) {
      this.pusher.connection?.unbind('connected', this.handlePusherConnected);
      this.pusher.unsubscribe('draftedPlayers');
    }
  }

  processPicks() {
    const { picks, players } = this.state;

    let pickHasChanged = false;

    // this.currentRound = picks[0].round;
    // this.currentPickNo = this.calculatePickNumber(picks[0].round,
    //     picks[0].pick);
    if (this.currentPick !== picks[0].pick) {
      pickHasChanged = true;
      this.currentPick = picks[0].pick;
      //this.pickTimerStart = new Date(picks[2].picktime).getTime();
    }

    // this.currentTeamID = parseInt(picks[0].fantasyteam_id);
    // for (var i = 0; i < this.teams.length; i++) {
    //     var team = this.teams[i];
    //     if (team.id == this.currentTeamID) {
    //         this.currentTeam = team;
    //         break;
    //     }
    // }

    //this.nextTeamID = parseInt(picks[1].fantasyteam_id);

    /* console.log('currentRound = ' + currentRound +
             ' currentPick = ' + currentPick +
             " pickHasChanged = " + pickHasChanged);
             console.log('just drafted player_id = ' + picks[2].player_id);
             console.log('players.length = ' + players.length); */

    // loop through picks and update the players array with new picks
    let found = 0;
    if (pickHasChanged) {
      for (let i = 0; i < players.length; i++) {
        const player = players[i];
        if (picks[2] && player.id === picks[2].player_id) {
          found++;
          player.fantasyteam_id = parseInt(picks[2].fantasyteam_id);
          player.round = picks[2].round;
          player.pick = picks[2].pick;
          player.pickNo = picks[2].pickNo;
          player.fantasyteam = picks[2].fantasyteam;
          player.owner = picks[2].owner;
          //console.log('player matched for just drafted');
        } else {
          if (picks[3] && player.id === picks[3].player_id) {
            found++;
            player.fantasyteam_id = parseInt(picks[3].fantasyteam_id);
            player.round = picks[3].round;
            player.pick = picks[3].pick;
            player.pickNo = picks[3].pickNo;
            player.fantasyteam = picks[3].fantasyteam;
            player.owner = picks[3].owner;
            //console.log('player previous matched');
          }
        }
        if (found === 2) {
          break;
        }
      }
      this.setState({ showPickbar: true });
    }
  }

  public render() {
    const { teams, players, picks, isMobile } = this.state;

    if (isMobile) {
      return (
        <>
          <MobileLayout
            teams={teams}
            players={players}
            picks={picks}
            initialTab={window.location.pathname.startsWith('/draft2/teams') ? 'rosters' : 'players'}
          />
          <ToastContainer theme="colored" position="bottom-center" className="mobile-toasts" />
        </>
      );
    }

    return (
      <>
        <Navigation />
        <Routes>
          <Route path="/draft2">
            <Route path="/draft2/teams" element={<Teams teams={teams} />} />
            <Route
              path="/draft2/players"
              element={<Players players={players} teams={teams} picks={picks} />}
            />
            <Route path="/draft2" element={<Navigate to="/draft2/players" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/draft2/players" replace />} />
        </Routes>
        <Picks picks={picks} />
        <ToastContainer theme="colored" />
      </>
    );
  }
}

export default App;
