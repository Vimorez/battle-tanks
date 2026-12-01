import { selectAllNgrxPlayers, selectNgrxPlayerCount, selectPlayersState } from './players.selectors';
import { PlayersState } from './players.reducer';

describe('players selectors', () => {
  const mockState: PlayersState = {
    players: [
      { id: 'player-1', position: { row: 1, col: 1 }, direction: 'down', health: 100, status: 'alive', score: 0, ammo: 10 },
      { id: 'player-2', position: { row: 2, col: 3 }, direction: 'up', health: 40, status: 'alive', score: 20, ammo: 5 }
    ]
  };

  it('selectAllNgrxPlayers should return the full players list', () => {
    const result = selectAllNgrxPlayers.projector(mockState);
    expect(result.length).toBe(2);
    expect(result).toEqual(mockState.players);
  });

  it('selectNgrxPlayerCount should return the correct count', () => {
    const players = selectAllNgrxPlayers.projector(mockState);
    const result = selectNgrxPlayerCount.projector(players);
    expect(result).toBe(2);
  });

  it('selectPlayersState should return the raw players state', () => {
    const rootState = { players: mockState };
    const result = selectPlayersState(rootState);
    expect(result).toEqual(mockState);
  });
});