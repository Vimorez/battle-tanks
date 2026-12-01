using StackExchange.Redis;

namespace BattleTanks_Backend.Services
{
    public interface IEventHistoryService
    {
        Task AddEventAsync(string topic, string payloadJson);
        Task<List<string>> GetRecentEventsAsync(int count);
    }

    public class EventHistoryService : IEventHistoryService
    {
        private readonly IConnectionMultiplexer redis;
        private const string HistoryKey = "battletanks:event-history";
        private const int MaxHistorySize = 100;

        public EventHistoryService(IConnectionMultiplexer redis)
        {
            this.redis = redis;
        }

        public async Task AddEventAsync(string topic, string payloadJson)
        {
            var database = redis.GetDatabase();

            var entry = System.Text.Json.JsonSerializer.Serialize(new
            {
                topic,
                payload = payloadJson,
                storedAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
            });

            await database.ListRightPushAsync(HistoryKey, entry);

            // Mantiene solo los ultimos MaxHistorySize eventos, borra los mas viejos.
            await database.ListTrimAsync(HistoryKey, -MaxHistorySize, -1);
        }

        public async Task<List<string>> GetRecentEventsAsync(int count)
        {
            var database = redis.GetDatabase();
            var values = await database.ListRangeAsync(HistoryKey, -count, -1);
            return values.Select(v => v.ToString()).ToList();
        }
    }
}