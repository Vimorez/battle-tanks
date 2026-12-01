import { createReducer, on } from '@ngrx/store';
import { ChatActions } from './chat.actions';
import { ChatMessageEvent } from '../core/chat.service';

export interface ChatState {
  messages: ChatMessageEvent[];
}

export const initialChatState: ChatState = {
  messages: []
};

const MAX_HISTORY = 100;

export const chatReducer = createReducer(
  initialChatState,
  on(ChatActions.messageReceived, (state, { playerId, playerName, message }) => {
    const updatedMessages = [...state.messages, { playerId, playerName, message }];
    const trimmed = updatedMessages.length > MAX_HISTORY
      ? updatedMessages.slice(updatedMessages.length - MAX_HISTORY)
      : updatedMessages;
    return { ...state, messages: trimmed };
  })
);