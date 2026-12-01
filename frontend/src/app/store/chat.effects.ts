import { Injectable, inject } from '@angular/core';
import { createEffect } from '@ngrx/effects';
import { map } from 'rxjs';
import { ChatService } from '../core/chat.service';
import { ChatActions } from './chat.actions';

@Injectable()
export class ChatEffects {
  private chatService = inject(ChatService);

  readonly messageReceived$ = createEffect(() =>
    this.chatService.messages$.pipe(
      map((event) => ChatActions.messageReceived(event))
    )
  );
}