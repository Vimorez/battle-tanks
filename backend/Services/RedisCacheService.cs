using StackExchange.Redis;

namespace BattleTanks_Backend.Services
{
    public interface IRedisCacheService
    {
        Task AddConnectedPlayerAsync(string playerId);
        Task RemoveConnectedPlayerAsync(string playerId);
        Task<List<string>> GetConnectedPlayersAsync();

        Task UpdateRankingAsync(string playerId, int score);
        Task<List<(string PlayerId, double Score)>> GetTopRankingAsync(int count);

        Task SaveSessionAsync(string token, string playerId, TimeSpan duration);
        Task<string?> GetSessionPlayerIdAsync(string token);
        Task SaveCachedTextAsync(string key, string value, TimeSpan duration);
        Task<string?> GetCachedTextAsync(string key);
        Task RemoveCachedTextAsync(string key);
    }

    public class RedisCacheService : IRedisCacheService
    {
        private readonly IConnectionMultiplexer redis;
        private const string ConnectedPlayersKey = "battletanks:connected-players";
        private const string RankingKey = "battletanks:ranking";
        private const string SessionKeyPrefix = "battletanks:session:";
        private const string CacheKeyPrefix = "battletanks:cache:";

        public RedisCacheService(IConnectionMultiplexer redis)
        {
            this.redis = redis;
        }

        public async Task AddConnectedPlayerAsync(string playerId)
        {
            var database = redis.GetDatabase();
            await database.SetAddAsync(ConnectedPlayersKey, playerId);
        }

        public async Task RemoveConnectedPlayerAsync(string playerId)
        {
            var database = redis.GetDatabase();
            await database.SetRemoveAsync(ConnectedPlayersKey, playerId);
        }

        public async Task<List<string>> GetConnectedPlayersAsync()
        {
            var database = redis.GetDatabase();
            var members = await database.SetMembersAsync(ConnectedPlayersKey);
            return members.Select(m => m.ToString()).ToList();
        }

        public async Task UpdateRankingAsync(string playerId, int score)
        {
            var database = redis.GetDatabase();
            await database.SortedSetAddAsync(RankingKey, playerId, score);
        }

        public async Task<List<(string PlayerId, double Score)>> GetTopRankingAsync(int count)
        {
            var database = redis.GetDatabase();
            var entries = await database.SortedSetRangeByRankWithScoresAsync(RankingKey, 0, count - 1, Order.Descending);
            return entries.Select(e => (e.Element.ToString(), e.Score)).ToList();
        }

        public async Task SaveSessionAsync(string token, string playerId, TimeSpan duration)
        {
            var database = redis.GetDatabase();
            await database.StringSetAsync(SessionKeyPrefix + token, playerId, duration);
        }

        public async Task<string?> GetSessionPlayerIdAsync(string token)
        {
            var database = redis.GetDatabase();
            var value = await database.StringGetAsync(SessionKeyPrefix + token);
            return value.HasValue ? value.ToString() : null;
        }

        public async Task SaveCachedTextAsync(string key, string value, TimeSpan duration)
        {
            var database = redis.GetDatabase();
            await database.StringSetAsync(CacheKeyPrefix + key, value, duration);
        }

        public async Task<string?> GetCachedTextAsync(string key)
        {
            var database = redis.GetDatabase();
            var value = await database.StringGetAsync(CacheKeyPrefix + key);
            return value.HasValue ? value.ToString() : null;
        }

        public async Task RemoveCachedTextAsync(string key)
        {
            var database = redis.GetDatabase();
            await database.KeyDeleteAsync(CacheKeyPrefix + key);
        }
    }
}