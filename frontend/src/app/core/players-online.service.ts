import { Injectable, inject } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ConnectionService } from './connection.service';
import { Direction } from './game-player.model';

export interface ExistingPlayerState {
  playerId: string;
  direction: Direction;
  row: number;
  col: number;
}

@Injectable({ providedIn: 'root' })
export class PlayersOnlineService {
  private connection = inject(ConnectionService);

  private playerJoinedSubject = new Subject<string>();
  private playerLeftSubject = new Subject<string>();
  private existingPlayersSubject = new Subject<ExistingPlayerState[]>();

  playerJoined$: Observable<string> = this.playerJoinedSubject.asObservable();
  playerLeft$: Observable<string> = this.playerLeftSubject.asObservable();
  existingPlayers$: Observable<ExistingPlayerState[]> = this.existingPlayersSubject.asObservable();

  constructor() {
    this.connection.hubConnection.on('PlayerJoined', (playerId: string) => {
      this.playerJoinedSubject.next(playerId);
    });

    this.connection.hubConnection.on('PlayerLeft', (playerId: string) => {
      this.playerLeftSubject.next(playerId);
    });

    this.connection.hubConnection.on('ExistingPlayers', (players: ExistingPlayerState[]) => {
      this.existingPlayersSubject.next(players);
    });
  }
}