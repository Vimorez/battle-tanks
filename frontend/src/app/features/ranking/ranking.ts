import { Component } from '@angular/core';

@Component({
  selector: 'app-ranking',
  template: `
    <div class="p-6 text-slate-100 font-arcade">
      <h2 class="text-xl text-purple-400 mb-4">Global Ranking</h2>
      <p class="text-slate-400">Top 10 players will appear here.</p>
    </div>
  `
})
export class Ranking {}