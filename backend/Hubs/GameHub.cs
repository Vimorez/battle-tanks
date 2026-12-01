using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;
using BattleTanks_Backend.Services;

namespace BattleTanks_Backend.Hubs
{
    public class PlayerState
    {
        public string PlayerId { get; set; } = string.Empty;
        public string Direction { get; set; } = "down";
        public int Row { get; set; } = 1;
        public int Col { get; set; } = 1;
    }

    public class GameHub : Hub
    {
        private static readonly ConcurrentDictionary<string, (string PlayerId, string RoomId)> ConnectionInfo = new();

        private static readonly ConcurrentDictionary<string, ConcurrentDictionary<string, PlayerState>> LastKnownPositionsByRoom = new();

        private readonly IMqttService mqttService;
        private readonly IEventHistoryService eventHistoryService;
        private readonly IRedisCacheService cacheService;

        public GameHub(IMqttService mqttService, IEventHistoryService eventHistoryService, IRedisCacheService cacheService)
        {
            this.mqttService = mqttService;
            this.eventHistoryService = eventHistoryService;
            this.cacheService = cacheService;
        }

        public async Task SendMove(string roomId, string playerId, string direction, long sentAtMs)
        {
            var roomPositions = LastKnownPositionsByRoom.GetOrAdd(roomId, _ => new ConcurrentDictionary<string, PlayerState>());

            roomPositions.AddOrUpdate(
                playerId,
                _ => MoveOneStep(new PlayerState { PlayerId = playerId }, direction),
                (_, existing) => MoveOneStep(existing, direction)
            );

            await Clients.OthersInGroup(roomId).SendAsync("ReceivePlayerMove", playerId, direction, sentAtMs);
        }

        public async Task JoinRoom(string roomId, string playerId)
        {
            ConnectionInfo[Context.ConnectionId] = (playerId, roomId);
            await Groups.AddToGroupAsync(Context.ConnectionId, roomId);
            await cacheService.AddConnectedPlayerAsync(playerId);

            var roomPositions = LastKnownPositionsByRoom.GetOrAdd(roomId, _ => new ConcurrentDictionary<string, PlayerState>());

            var existingPlayersWithState = ConnectionInfo.Values
                .Where(info => info.RoomId == roomId && info.PlayerId != playerId)
                .Select(info => info.PlayerId)
                .Distinct()
                .Select(id =>
                    roomPositions.TryGetValue(id, out var state)
                        ? state
                        : new PlayerState { PlayerId = id, Direction = "down", Row = 1, Col = 1 }
                ).ToList();

            await Clients.Caller.SendAsync("ExistingPlayers", existingPlayersWithState);

            await Clients.Group(roomId).SendAsync("PlayerJoined", playerId);

            var recentEvents = await eventHistoryService.GetRecentEventsAsync(50);
            await Clients.Caller.SendAsync("EventHistory", recentEvents);
        }

        public async Task SendChatMessage(string roomId, string playerId, string playerName, string message)
        {
            await Clients.Group(roomId).SendAsync("ReceiveChatMessage", playerId, playerName, message);
        }

        public async Task DestroyBlock(string roomId, int row, int col)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            await Clients.Group(roomId).SendAsync("BlockDestroyed", row, col, sentAtMs);
            await mqttService.PublishBlockDestroyedAsync(row, col);
        }

        public async Task SpawnPowerUp(int row, int col)
        {
            await mqttService.PublishPowerUpSpawnedAsync(row, col);
        }

        public async Task CollectPowerUp(string playerId)
        {
            await mqttService.PublishPowerUpCollectedAsync(playerId);
        }

        public async Task HitPlayer(string playerId, int amount)
        {
            await mqttService.PublishPlayerHitAsync(playerId, amount);
        }

        public async Task EndGame(string winnerId)
        {
            await mqttService.PublishGameEndedAsync(winnerId);
        }

        public async Task UpdateScore(string playerId, int score)
        {
            await cacheService.UpdateRankingAsync(playerId, score);
        }

        public async Task<List<object>> GetTopRanking()
        {
            var top = await cacheService.GetTopRankingAsync(10);
            return top.Select(entry => (object)new { playerId = entry.PlayerId, score = entry.Score }).ToList();
        }

        public override async Task OnConnectedAsync()
        {
            Console.WriteLine($"Player connected: {Context.ConnectionId}");
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            if (ConnectionInfo.TryRemove(Context.ConnectionId, out var info))
            {
                await cacheService.RemoveConnectedPlayerAsync(info.PlayerId);
                await Clients.Group(info.RoomId).SendAsync("PlayerLeft", info.PlayerId);
            }
            Console.WriteLine($"Player disconnected: {Context.ConnectionId}");
            await base.OnDisconnectedAsync(exception);
        }

        private static PlayerState MoveOneStep(PlayerState state, string direction)
        {
            var newRow = state.Row;
            var newCol = state.Col;

            if (direction == "up") newRow -= 1;
            if (direction == "down") newRow += 1;
            if (direction == "left") newCol -= 1;
            if (direction == "right") newCol += 1;

            return new PlayerState
            {
                PlayerId = state.PlayerId,
                Direction = direction,
                Row = newRow,
                Col = newCol
            };
        }
    }
}