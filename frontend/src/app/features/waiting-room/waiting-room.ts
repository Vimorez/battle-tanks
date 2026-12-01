import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RoomService, RoomResponse } from '../../core/room.service';

@Component({
  selector: 'app-waiting-room',
  imports: [FormsModule],
  templateUrl: './waiting-room.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WaitingRoom implements OnInit {
  private roomService = inject(RoomService);
  private router = inject(Router);

  readonly newRoomName = signal('');
  readonly rooms = signal<RoomResponse[]>([]);
  readonly roomError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadRooms();
  }

  loadRooms(): void {
    this.roomError.set(null);
    this.roomService.getRooms().subscribe({
      next: (rooms) => this.rooms.set(rooms),
      error: () => this.roomError.set('Could not load rooms.')
    });
  }

  createRoom(): void {
    this.roomError.set(null);
    const mapName = this.newRoomName().trim() || 'default';
    this.roomService.createRoom(mapName).subscribe({
      next: (room) => this.router.navigate(['/room', room.id]),
      error: (err) => this.roomError.set(err.error?.message ?? 'Could not create room.')
    });
  }

  joinRoom(roomId: string): void {
    this.router.navigate(['/room', roomId]);
  }
}