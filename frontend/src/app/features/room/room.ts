import { Component, OnInit, inject, signal, effect } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ConnectionService } from '../../core/connection.service';
import { ChatService, ChatMessageEvent } from '../../core/chat.service';
import { MovementService } from '../../core/movement.service';
import { LatencyTrackerService } from '../../core/latency-tracker.service';
import { MqttService } from '../../core/mqtt.service';
import { Game } from '../game/game';

@Component({
  selector: 'app-room',
  imports: [FormsModule, Game],
  templateUrl: './room.html',
  styleUrl: './room.scss'
})
export class Room implements OnInit {
  private route = inject(ActivatedRoute);
  private chatService = inject(ChatService);
  private movementService = inject(MovementService);
  readonly connection = inject(ConnectionService);
  readonly mqttService = inject(MqttService);
  readonly latencyTracker = new LatencyTrackerService();
  readonly mqttLatencyTracker = new LatencyTrackerService();

  roomId = '';
  newMessage = '';
  readonly chatMessages = signal<ChatMessageEvent[]>([]);
  readonly enteredGame = signal(false);

  private readonly chatColors = [
    'text-green-400',
    'text-purple-400',
    'text-cyan-400',
    'text-pink-400',
    'text-yellow-400',
    'text-orange-400'
  ];

  private readonly mqttLatencyEffect = effect(() => {
    const event = this.mqttService.lastBlockDestroyed();
    if (event) {
      this.mqttLatencyTracker.recordLatency(event.latencyMs);
    }
  });

  ngOnInit(): void {
    this.roomId = this.route.snapshot.paramMap.get('roomId') ?? '';
    this.connection.joinRoom(this.roomId);

    this.chatService.messages$.subscribe((message) => {
      this.chatMessages.update((messages) => [...messages, message]);
    });

    this.movementService.moveReceived$.subscribe(({ latencyMs }) => {
      this.latencyTracker.recordLatency(latencyMs);
    });
  }

  sendMessage(): void {
    if (this.newMessage.trim().length === 0) {
      return;
    }
    this.chatService.sendMessage(this.newMessage);
    this.newMessage = '';
  }

  enterGame(): void {
    this.enteredGame.set(true);
  }

  getMessageColor(playerId: string): string {
    let hash = 0;
    for (let i = 0; i < playerId.length; i++) {
      hash = playerId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % this.chatColors.length;
    return this.chatColors[index];
  }
}