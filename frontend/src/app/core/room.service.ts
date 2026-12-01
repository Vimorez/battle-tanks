import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_HOST } from './api-config';

export interface RoomResponse {
  id: string;
  selectedMap: string;
  status: string;
  playerCount: number;
  maxPlayers: number;
}

const API_BASE_URL = `${API_HOST}/api/room`;

@Injectable({ providedIn: 'root' })
export class RoomService {
  private http = inject(HttpClient);

  getRooms(): Observable<RoomResponse[]> {
    return this.http.get<RoomResponse[]>(API_BASE_URL);
  }

  createRoom(selectedMap: string = 'default'): Observable<RoomResponse> {
    return this.http.post<RoomResponse>(API_BASE_URL, { selectedMap });
  }

  joinRoom(roomId: string, playerId: number): Observable<RoomResponse> {
    return this.http.put<RoomResponse>(`${API_BASE_URL}/${roomId}/join`, { playerId });
  }
}