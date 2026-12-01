using BattleTanks_Backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace BattleTanks_Backend.Controllers
{
    [ApiController]
    [Route("api/ranking")]
    public class RankingController : ControllerBase
    {
        private readonly IRedisCacheService cacheService;

        public RankingController(IRedisCacheService cacheService)
        {
            this.cacheService = cacheService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTopRanking([FromQuery] int count = 10)
        {
            var top = await cacheService.GetTopRankingAsync(count);
            var response = top.Select(entry => new { playerId = entry.PlayerId, score = entry.Score });
            return Ok(response);
        }
    }
}