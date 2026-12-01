import { createActionGroup, props } from '@ngrx/store';
import { Direction, GridPosition } from '../core/game-player.model';

export const PlayersActions = createActionGroup({
  source: 'Players',
  events: {
    'Player Joined': props<{ playerId: string }>(),
    'Player Joined With State': props<{ playerId: string; position: GridPosition; direction: Direction }>(),
    'Player Moved': props<{ playerId: string; position: GridPosition; direction: Direction }>(),
    'Player Left': props<{ playerId: string }>(),
    'Score Added': props<{ playerId: string; points: number }>(),
    'Ammo Used': props<{ playerId: string }>(),
    'Ammo Reloaded': props<{ playerId: string }>(),
    'Damage Taken': props<{ playerId: string; amount: number }>()
  }
});