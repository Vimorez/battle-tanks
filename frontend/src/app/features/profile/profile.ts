import { Component, inject } from '@angular/core';
import { ConnectionService } from '../../core/connection.service';

@Component({
  selector: 'app-profile',
  template: `
    <div class="p-6 text-slate-100 font-arcade">
      <h2 class="text-xl text-purple-400 mb-4">My Profile</h2>
      <p class="text-green-400">Player ID: {{ connection.playerId }}</p>
    </div>
  `
})
export class Profile {
  readonly connection = inject(ConnectionService);
}