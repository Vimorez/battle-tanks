import { Injectable, inject } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ConnectionService } from './connection.service';
import { AuthService } from './auth.service';

export interface ChatMessageEvent {
  playerId: string;
  playerName: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private connection = inject(ConnectionService);
  private authService = inject(AuthService);

  private chatMessageSubject = new Subject<ChatMessageEvent>();
  messages$: Observable<ChatMessageEvent> = this.chatMessageSubject.asObservable();

  constructor() {
    this.connection.hubConnection.on(
      'ReceiveChatMessage',
      (playerId: string, playerName: string, message: string) => {
        this.chatMessageSubject.next({ playerId, playerName, message });
      }
    );
  }

  sendMessage(message: string): void {
    const roomId = this.connection.getCurrentRoomId();
    if (this.connection.isConnected() && roomId) {
      const displayName = this.authService.getUsername() ?? this.connection.playerId;
      this.connection.hubConnection
        .invoke('SendChatMessage', roomId, this.connection.playerId, displayName, message)
        .catch((err) => console.error('Error sending message: ', err));
    } else {
      console.warn('There is no active connection or room to send messages to.');
    }
  }
}