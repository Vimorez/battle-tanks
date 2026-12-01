import { Injectable, signal } from '@angular/core';
import mqtt, { MqttClient } from 'mqtt';

export interface BlockDestroyedMqttEvent {
  row: number;
  col: number;
  latencyMs: number;
}

export interface PowerUpSpawnedEvent {
  row: number;
  col: number;
  id: string;
}

export interface PowerUpCollectedEvent {
  playerId: string;
  id: string;
}

export interface PlayerHitEvent {
  playerId: string;
  amount: number;
  id: string;
}

export interface GameEndedEvent {
  winnerId: string;
}

@Injectable({ providedIn: 'root' })
export class MqttService {
  private client: MqttClient | null = null;

  readonly lastBlockDestroyed = signal<BlockDestroyedMqttEvent | null>(null);
  readonly powerUpSpawned = signal<PowerUpSpawnedEvent | null>(null);
  readonly powerUpCollected = signal<PowerUpCollectedEvent | null>(null);
  readonly playerHit = signal<PlayerHitEvent | null>(null);
  readonly gameEnded = signal<GameEndedEvent | null>(null);

  connect(): void {
    this.client = mqtt.connect('ws://localhost:8083/mqtt');

    this.client.on('connect', () => {
      console.log('Connected to MQTT broker');
      this.client?.subscribe('battletanks/block-destroyed');
      this.client?.subscribe('battletanks/powerup/spawned');
      this.client?.subscribe('battletanks/powerup/collected', { qos: 1 });
      this.client?.subscribe('battletanks/collision/player-hit', { qos: 1 });
      this.client?.subscribe('battletanks/game/ended', { qos: 2 });
    });

    this.client.on('message', (topic, payload) => {
      const data = JSON.parse(payload.toString());

      switch (topic) {
        case 'battletanks/block-destroyed':
          this.lastBlockDestroyed.set({
            row: data.row,
            col: data.col,
            latencyMs: Date.now() - data.sentAtMs
          });
          break;
        case 'battletanks/powerup/spawned':
          this.powerUpSpawned.set({ row: data.row, col: data.col, id: data.id });
          break;
        case 'battletanks/powerup/collected':
          this.powerUpCollected.set({ playerId: data.playerId, id: data.id });
          break;
        case 'battletanks/collision/player-hit':
          this.playerHit.set({ playerId: data.playerId, amount: data.amount, id: data.id });
          break;
        case 'battletanks/game/ended':
          this.gameEnded.set({ winnerId: data.winnerId });
          break;
      }
    });
  }

  publishSpawnPowerUp(row: number, col: number, id: string): void {
    this.client?.publish('battletanks/powerup/spawned', JSON.stringify({ row, col, id }));
  }

  publishCollectPowerUp(playerId: string, id: string): void {
    this.client?.publish('battletanks/powerup/collected', JSON.stringify({ playerId, id }), { qos: 1 });
  }

  publishHitPlayer(playerId: string, amount: number, id: string): void {
    this.client?.publish('battletanks/collision/player-hit', JSON.stringify({ playerId, amount, id }), { qos: 1 });
  }
}