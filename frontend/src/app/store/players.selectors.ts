import { createFeatureSelector, createSelector } from '@ngrx/store';
import { PlayersState } from './players.reducer';

export const selectPlayersState = createFeatureSelector<PlayersState>('players');

export const selectAllNgrxPlayers = createSelector(
  selectPlayersState,
  (state) => state.players
);

export const selectNgrxPlayerCount = createSelector(
  selectAllNgrxPlayers,
  (players) => players.length
);