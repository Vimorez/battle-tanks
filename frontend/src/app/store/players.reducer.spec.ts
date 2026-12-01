import { PlayersActions } from './players.actions';
import { playersReducer, initialPlayersState } from './players.reducer';

describe('playersReducer', () => {
  it('should return the initial state for an unknown action', () => {
    const action = { type: 'UNKNOWN' };
    const state = playersReducer(undefined, action);
    expect(state).toEqual(initialPlayersState);
  });

  it('should add a new player on playerJoined', () => {
    const action = PlayersActions.playerJoined({ playerId: 'player-1' });
    const state = playersReducer(initialPlayersState, action);

    expect(state.players.length).toBe(1);
    expect(state.players[0].id).toBe('player-1');
    expect(state.players[0].health).toBe(100);
    expect(state.players[0].ammo).toBe(10);
  });

  it('should not duplicate a player that already exists', () => {
    const action = PlayersActions.playerJoined({ playerId: 'player-1' });
    const stateAfterFirst = playersReducer(initialPlayersState, action);
    const stateAfterSecond = playersReducer(stateAfterFirst, action);

    expect(stateAfterSecond.players.length).toBe(1);
  });

  it('should update position and direction on playerMoved', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    const moved = playersReducer(
      joined,
      PlayersActions.playerMoved({ playerId: 'player-1', position: { row: 5, col: 3 }, direction: 'left' })
    );

    expect(moved.players[0].position).toEqual({ row: 5, col: 3 });
    expect(moved.players[0].direction).toBe('left');
  });

  it('should remove a player on playerLeft', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    const left = playersReducer(joined, PlayersActions.playerLeft({ playerId: 'player-1' }));

    expect(left.players.length).toBe(0);
  });

  it('should add points on scoreAdded', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    const scored = playersReducer(joined, PlayersActions.scoreAdded({ playerId: 'player-1', points: 10 }));

    expect(scored.players[0].score).toBe(10);
  });

  it('should reduce ammo on ammoUsed, but never below 0', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    let state = joined;

    for (let i = 0; i < 12; i++) {
      state = playersReducer(state, PlayersActions.ammoUsed({ playerId: 'player-1' }));
    }

    expect(state.players[0].ammo).toBe(0);
  });

  it('should restore ammo on ammoReloaded', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    const reloaded = playersReducer(joined, PlayersActions.ammoReloaded({ playerId: 'player-1' }));

    expect(reloaded.players[0].ammo).toBe(20);
  });

  it('should reduce health and update status to dead on damageTaken', () => {
    const joined = playersReducer(initialPlayersState, PlayersActions.playerJoined({ playerId: 'player-1' }));
    const damaged = playersReducer(joined, PlayersActions.damageTaken({ playerId: 'player-1', amount: 100 }));

    expect(damaged.players[0].health).toBe(0);
    expect(damaged.players[0].status).toBe('dead');
  });
});