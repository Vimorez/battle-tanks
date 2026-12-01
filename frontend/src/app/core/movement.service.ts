import { Injectable, inject } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ConnectionService } from './connection.service';
import { Direction } from './game-player.model';

export interface PlayerMoveEvent {
  playerId: string;
  direction: Direction;
  latencyMs: number;
}

@Injectable({ providedIn: 'root' })
export class MovementService {
  private connection = inject(ConnectionService);

  private moveReceivedSubject = new Subject<PlayerMoveEvent>();
  moveReceived$: Observable<PlayerMoveEvent> = this.moveReceivedSubject.asObservable();

  constructor() {
    this.connection.hubConnection.on(
      'ReceivePlayerMove',
      (playerId: string, direction: Direction, sentAtMs: number) => {
        const latencyMs = Date.now() - sentAtMs;
        this.moveReceivedSubject.next({ playerId, direction, latencyMs });
      }
    );
  }

  sendPlayerMove(direction: Direction): void {
    const roomId = this.connection.getCurrentRoomId();
    if (this.connection.isConnected() && roomId) {
      const sentAtMs = Date.now();
      this.connection.hubConnection
        .invoke('SendMove', roomId, this.connection.playerId, direction, sentAtMs)
        .catch((err) => console.error('Error sending movement: ', err));
    } else {
      console.warn('There is no active connection or room to send movement to');
    }
  }
}