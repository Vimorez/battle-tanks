import { createActionGroup, props } from '@ngrx/store';
import { ChatMessageEvent } from '../core/chat.service';

export const ChatActions = createActionGroup({
  source: 'Chat',
  events: {
    'Message Received': props<ChatMessageEvent>()
  }
});