import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';

import { routes } from './app.routes';
import { playersReducer } from './store/players.reducer';
import { PlayersEffects } from './store/players.effects';
import { chatReducer } from './store/chat.reducer';
import { ChatEffects } from './store/chat.effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    provideStore({ players: playersReducer, chat: chatReducer }),
    provideEffects([PlayersEffects, ChatEffects])
  ]
};