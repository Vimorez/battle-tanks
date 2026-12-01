import { Injectable, inject } from '@angular/core';
import { createEffect } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { map, switchMap, from } from 'rxjs';
import { MovementService } from '../core/movement.service';
import { PlayersOnlineService } from '../core/players-online.service';
import { PlayersActions } from './players.actions';
import { selectAllNgrxPlayers } from './players.selectors';
import { NgrxPlayer } from './players.reducer';
import { applyDirection } from '../core/game-player.model';

@Injectable()
export class PlayersEffects {
  private movementService = inject(MovementService);
  private playersOnlineService = inject(PlayersOnlineService);
  private store = inject(Store);

  private currentPlayers: NgrxPlayer[] = [];

  constructor() {
    this.store.select(selectAllNgrxPlayers).subscribe((players) => {
      this.currentPlayers = players;
    });
  }

  readonly existingPlayers$ = createEffect(() =>
    this.playersOnlineService.existingPlayers$.pipe(
      switchMap((players) =>
        from(
          players.map((p) =>
            PlayersActions.playerJoinedWithState({
              playerId: p.playerId,
              position: { row: p.row, col: p.col },
              direction: p.direction
            })
          )
        )
      )
    )
  );

  readonly movementReceived$ = createEffect(() =>
    this.movementService.moveReceived$.pipe(
      map(({ playerId, direction }) => {
        const current = this.currentPlayers.find((p) => p.id === playerId);
        const position = current?.position ?? { row: 1, col: 1 };
        const newPosition = applyDirection(position, direction);

        return PlayersActions.playerMoved({ playerId, position: newPosition, direction });
      })
    )
  );

  readonly playerJoined$ = createEffect(() =>
    this.playersOnlineService.playerJoined$.pipe(
      map((playerId) => PlayersActions.playerJoined({ playerId }))
    )
  );

  readonly playerLeft$ = createEffect(() =>
    this.playersOnlineService.playerLeft$.pipe(
      map((playerId) => PlayersActions.playerLeft({ playerId }))
    )
  );
}