using BattleTanks_Backend.Data;
using BattleTanks_Backend.DTOs;
using BattleTanks_Backend.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace BattleTanks_Backend.Services
{
    public class RoomService : IRoomService
    {
        private const int MaxPlayersPerRoom = 4;
        private const string RoomsCacheKey = "rooms-list";
        private static readonly TimeSpan RoomsCacheDuration = TimeSpan.FromSeconds(5);

        private readonly AppDbContext database;
        private readonly IRedisCacheService cacheService;

        public RoomService(AppDbContext database, IRedisCacheService cacheService)
        {
            this.database = database;
            this.cacheService = cacheService;
        }

        public async Task<List<RoomResponse>> GetRoomsAsync()
        {
            var cached = await cacheService.GetCachedTextAsync(RoomsCacheKey);
            if (cached != null)
            {
                return JsonSerializer.Deserialize<List<RoomResponse>>(cached) ?? new List<RoomResponse>();
            }

            var rooms = await database.GameSessions
                .AsNoTracking()
                .Include(room => room.ConnectedPlayers)
                .ToListAsync();

            var response = rooms.Select(ToRoomResponse).ToList();

            var json = JsonSerializer.Serialize(response);
            await cacheService.SaveCachedTextAsync(RoomsCacheKey, json, RoomsCacheDuration);

            return response;
        }

        public async Task<RoomResponse> CreateRoomAsync(CreateRoomRequest request)
        {
            var region = Enum.TryParse<GameRegion>(request.Region, out var parsedRegion)
                ? parsedRegion
                : GameRegion.SouthAmerica;

            var newRoom = new GameSession
            {
                SelectedMap = request.SelectedMap,
                Status = SessionStatus.Waiting,
                Region = region
            };

            database.GameSessions.Add(newRoom);
            await database.SaveChangesAsync();

            await cacheService.RemoveCachedTextAsync(RoomsCacheKey);

            return ToRoomResponse(newRoom);
        }

        public async Task<RoomJoinResult> JoinRoomAsync(Guid roomId, JoinRoomRequest request)
        {
            var room = await database.GameSessions
                .Include(r => r.ConnectedPlayers)
                .FirstOrDefaultAsync(r => r.Id == roomId);

            if (room == null)
            {
                return new RoomJoinResult { Success = false, ErrorMessage = "Room not found." };
            }

            if (room.ConnectedPlayers.Count >= MaxPlayersPerRoom)
            {
                return new RoomJoinResult { Success = false, ErrorMessage = "Room is full." };
            }

            var player = await database.Players.FindAsync(request.PlayerId);
            if (player == null)
            {
                return new RoomJoinResult { Success = false, ErrorMessage = "Player not found." };
            }

            var alreadyInRoom = room.ConnectedPlayers.Any(p => p.Id == player.Id);
            if (alreadyInRoom)
            {
                return new RoomJoinResult { Success = false, ErrorMessage = "Player already in this room." };
            }

            room.ConnectedPlayers.Add(player);
            await database.SaveChangesAsync();

            await cacheService.RemoveCachedTextAsync(RoomsCacheKey);

            return new RoomJoinResult { Success = true, Room = ToRoomResponse(room) };
        }

        private static RoomResponse ToRoomResponse(GameSession room)
        {
            return new RoomResponse
            {
                Id = room.Id,
                SelectedMap = room.SelectedMap,
                Status = room.Status.ToString(),
                Region = room.Region.ToString(),
                PlayerCount = room.ConnectedPlayers.Count,
                MaxPlayers = MaxPlayersPerRoom
            };
        }
    }
}