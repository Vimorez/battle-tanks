using BattleTanks_Backend.Data;
using BattleTanks_Backend.Models;
using BattleTanks_Backend.Services;
using EFCore.BulkExtensions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Diagnostics;

namespace BattleTanks_Backend.Controllers
{
    [ApiController]
    [Route("api/benchmark")]
    public class BenchmarkController : ControllerBase
    {
        private readonly AppDbContext database;
        private readonly IRedisCacheService cacheService;
        private readonly IDbContextFactory<AppDbContext> dbContextFactory;

        public BenchmarkController(AppDbContext database, IRedisCacheService cacheService, IDbContextFactory<AppDbContext> dbContextFactory)
        {
            this.database = database;
            this.cacheService = cacheService;
            this.dbContextFactory = dbContextFactory;
        }

        [HttpPost("bulk-insert-players")]
        public async Task<IActionResult> BulkInsertPlayers([FromQuery] int count = 100)
        {
            var players = new List<Player>();
            for (int i = 0; i < count; i++)
            {
                players.Add(new Player
                {
                    Username = $"bulk-test-{Guid.NewGuid():N}".Substring(0, 20),
                    Email = $"{Guid.NewGuid():N}@bulktest.com",
                    PasswordHash = "not-a-real-password-hash"
                });
            }

            var stopwatch = Stopwatch.StartNew();
            await database.BulkInsertAsync(players);
            stopwatch.Stop();

            return Ok(new { insertedCount = count, elapsedMs = stopwatch.ElapsedMilliseconds });
        }

        [HttpPost("normal-insert-players")]
        public async Task<IActionResult> NormalInsertPlayers([FromQuery] int count = 100)
        {
            var stopwatch = Stopwatch.StartNew();

            for (int i = 0; i < count; i++)
            {
                database.Players.Add(new Player
                {
                    Username = $"normal-test-{Guid.NewGuid():N}".Substring(0, 20),
                    Email = $"{Guid.NewGuid():N}@normaltest.com",
                    PasswordHash = "not-a-real-password-hash"
                });
            }
            await database.SaveChangesAsync();

            stopwatch.Stop();

            return Ok(new { insertedCount = count, elapsedMs = stopwatch.ElapsedMilliseconds });
        }

        [HttpGet("check-session-postgres")]
        public async Task<IActionResult> CheckSessionInPostgres([FromQuery] int playerId)
        {
            var stopwatch = Stopwatch.StartNew();
            var player = await database.Players.AsNoTracking().FirstOrDefaultAsync(p => p.Id == playerId);
            stopwatch.Stop();

            return Ok(new { found = player != null, elapsedMs = stopwatch.Elapsed.TotalMilliseconds });
        }

        [HttpGet("check-session-redis")]
        public async Task<IActionResult> CheckSessionInRedis([FromQuery] string token)
        {
            var stopwatch = Stopwatch.StartNew();
            var playerId = await cacheService.GetSessionPlayerIdAsync(token);
            stopwatch.Stop();

            return Ok(new { found = playerId != null, elapsedMs = stopwatch.Elapsed.TotalMilliseconds });
        }

        [HttpGet("simulate-high-load")]
        public async Task<IActionResult> SimulateHighLoad([FromQuery] int concurrentPlayers = 100)
        {
            var stopwatch = Stopwatch.StartNew();

            var tasks = new List<Task>();
            for (int i = 0; i < concurrentPlayers; i++)
            {
                tasks.Add(QueryRoomsWithOwnContextAsync());
            }
            await Task.WhenAll(tasks);

            stopwatch.Stop();

            return Ok(new
            {
                simulatedPlayers = concurrentPlayers,
                totalElapsedMs = stopwatch.Elapsed.TotalMilliseconds,
                averageMsPerRequest = stopwatch.Elapsed.TotalMilliseconds / concurrentPlayers
            });
        }

        private async Task QueryRoomsWithOwnContextAsync()
        {
            using var context = await dbContextFactory.CreateDbContextAsync();
            await context.GameSessions.AsNoTracking().ToListAsync();
        }

                [HttpPost("test-shard-router")]
        public async Task<IActionResult> TestShardRouter([FromQuery] string region, [FromServices] IShardRouterService shardRouter)
        {
            if (!Enum.TryParse<GameRegion>(region, out var parsedRegion))
            {
                return BadRequest(new { message = "Invalid region. Use NorthAmerica, Europe, or SouthAmerica." });
            }

            using var shardContext = shardRouter.GetContextForRegion(parsedRegion);

            var testRoom = new GameSession
            {
                SelectedMap = "shard-test",
                Status = SessionStatus.Waiting,
                Region = parsedRegion
            };

            shardContext.GameSessions.Add(testRoom);
            await shardContext.SaveChangesAsync();

            var roomCountInThisShard = await shardContext.GameSessions.AsNoTracking().CountAsync();

            return Ok(new
            {
                region = parsedRegion.ToString(),
                roomCreatedId = testRoom.Id,
                totalRoomsInThisShard = roomCountInThisShard
            });
        }
    }
}