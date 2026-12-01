import { Injectable, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { API_HOST } from './api-config';

@Injectable({ providedIn: 'root' })
export class ConnectionService {
  readonly hubConnection: signalR.HubConnection;
  readonly playerId: string = 'player-' + Math.floor(Math.random() * 10000);
  readonly eventHistory = signal<string[]>([]);

  readonly currentRoomId = signal<string | null>(null);

  constructor() {
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5283/gamehub')
      .withAutomaticReconnect()
      .build();

    this.hubConnection.on('EventHistory', (events: string[]) => {
      this.eventHistory.set(events);
    });
  }

  connect(): void {
    this.hubConnection
      .start()
      .then(() => {
        console.log('Connected to the SignalR Hub');
      })
      .catch((err) => console.error('Error connecting to SignalR: ', err));
  }

    joinRoom(roomId: string): void {
    this.currentRoomId.set(roomId);
    this.hubConnection.invoke('JoinRoom', roomId, this.playerId)
      .catch((err) => console.error('Error joining room: ', err));
  }

  getCurrentRoomId(): string | null {
    return this.currentRoomId();
  }

  isConnected(): boolean {
    return this.hubConnection.state === signalR.HubConnectionState.Connected;
  }
}