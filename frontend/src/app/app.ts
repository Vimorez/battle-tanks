import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { ConnectionService } from './core/connection.service';
import { MqttService } from './core/mqtt.service';
import { AuthService } from './core/auth.service';
import { Login } from './features/auth/login';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Login],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  readonly connection = inject(ConnectionService);
  private mqttService = inject(MqttService);
  private authService = inject(AuthService);
  protected readonly title = signal('BattleTanks-Frontend');
  readonly isLoggedIn = signal(false);

  ngOnInit(): void {
    this.isLoggedIn.set(this.authService.isLoggedIn());
    if (this.isLoggedIn()) {
      this.connection.connect();
      this.mqttService.connect();
    }
  }

  onLoginSuccess(): void {
    this.isLoggedIn.set(true);
    this.connection.connect();
    this.mqttService.connect();
  }
}