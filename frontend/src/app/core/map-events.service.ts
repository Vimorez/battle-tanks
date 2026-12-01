import { Injectable, inject } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ConnectionService } from './connection.service';

export interface BlockDestroyedEvent {
  row: number;
  col: number;
  latencyMs: number;
}

@Injectable({ providedIn: 'root' })
export class MapEventsService {
  private connection = inject(ConnectionService);

  private blockDestroyedSubject = new Subject<BlockDestroyedEvent>();
  blockDestroyed$: Observable<BlockDestroyedEvent> = this.blockDestroyedSubject.asObservable();

  constructor() {
    this.connection.hubConnection.on('BlockDestroyed', (row: number, col: number, sentAtMs: number) => {
      const latencyMs = Date.now() - sentAtMs;
      this.blockDestroyedSubject.next({ row, col, latencyMs });
    });
  }

  sendDestroyBlock(row: number, col: number): void {
    const roomId = this.connection.getCurrentRoomId();
    if (this.connection.isConnected() && roomId) {
      this.connection.hubConnection.invoke('DestroyBlock', roomId, row, col)
        .catch((err) => console.error('Error destroying block: ', err));
    } else {
      console.warn('There is no active connection or room to send this event to.');
    }
  }
}