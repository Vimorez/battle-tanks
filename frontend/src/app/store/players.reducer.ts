import { createReducer, on } from '@ngrx/store';
import { PlayersActions } from './players.actions';
import { GridPosition, Direction, PlayerStatus, getStatusFromHealth } from '../core/game-player.model';

export interface NgrxPlayer {
  id: string;
  position: GridPosition;
  direction: Direction;
  health: number;
  status: PlayerStatus;
  score: number;
  ammo: number;
}

export interface PlayersState {
  players: NgrxPlayer[];
}

export const initialPlayersState: PlayersState = {
  players: []
};

const DEFAULT_AMMO = 10;

export const playersReducer = createReducer(
  initialPlayersState,

  on(PlayersActions.playerJoined, (state, { playerId }) => {
    const alreadyExists = state.players.some((player) => player.id === playerId);
    if (alreadyExists) {
      return state;
    }
    const newPlayer: NgrxPlayer = {
      id: playerId,
      position: { row: 1, col: 1 },
      direction: 'down',
      health: 100,
      status: 'alive',
      score: 0,
      ammo: DEFAULT_AMMO
    };
    return { ...state, players: [...state.players, newPlayer] };
  }),

  on(PlayersActions.playerJoinedWithState, (state, { playerId, position, direction }) => {
    const alreadyExists = state.players.some((player) => player.id === playerId);
    if (alreadyExists) {
      return state;
    }
    const newPlayer: NgrxPlayer = {
      id: playerId,
      position,
      direction,
      health: 100,
      status: 'alive',
      score: 0,
      ammo: DEFAULT_AMMO
    };
    return { ...state, players: [...state.players, newPlayer] };
  }),

  on(PlayersActions.playerMoved, (state, { playerId, position, direction }) => ({
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, position, direction } : player
    )
  })),

  on(PlayersActions.playerLeft, (state, { playerId }) => ({
    ...state,
    players: state.players.filter((player) => player.id !== playerId)
  })),

  on(PlayersActions.scoreAdded, (state, { playerId, points }) => ({
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, score: player.score + points } : player
    )
  })),

  on(PlayersActions.ammoUsed, (state, { playerId }) => ({
    ...state,
    players: state.players.map((player) =>
      player.id === playerId && player.ammo > 0 ? { ...player, ammo: player.ammo - 1 } : player
    )
  })),

  on(PlayersActions.ammoReloaded, (state, { playerId }) => ({
    ...state,
    players: state.players.map((player) =>
      player.id === playerId ? { ...player, ammo: player.ammo + DEFAULT_AMMO } : player
    )
  })),

  on(PlayersActions.damageTaken, (state, { playerId, amount }) => ({
    ...state,
    players: state.players.map((player) => {
      if (player.id !== playerId) return player;
      const health = Math.max(0, player.health - amount);
      return { ...player, health, status: getStatusFromHealth(health) };
    })
  }))
);