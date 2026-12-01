import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/waiting-room/waiting-room').then((m) => m.WaitingRoom)
  },
  {
    path: 'room/:roomId',
    loadComponent: () => import('./features/room/room').then((m) => m.Room)
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile').then((m) => m.Profile)
  },
  {
    path: 'ranking',
    loadComponent: () => import('./features/ranking/ranking').then((m) => m.Ranking)
  }
];