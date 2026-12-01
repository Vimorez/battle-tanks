using BattleTanks_Backend.Data;
using BattleTanks_Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace BattleTanks_Backend.Services
{
    public interface IShardRouterService
    {
        AppDbContext GetContextForRegion(GameRegion region);
    }

    public class ShardRouterService : IShardRouterService
    {
        private readonly IConfiguration settings;

        public ShardRouterService(IConfiguration settings)
        {
            this.settings = settings;
        }

        public AppDbContext GetContextForRegion(GameRegion region)
        {
            var connectionKey = region switch
            {
                GameRegion.NorthAmerica => "ConnectionStrings:ShardNorthAmerica",
                GameRegion.Europe => "ConnectionStrings:ShardEurope",
                GameRegion.SouthAmerica => "ConnectionStrings:ShardSouthAmerica",
                _ => "ConnectionStrings:ShardSouthAmerica"
            };

            var connectionString = settings[connectionKey];

            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseNpgsql(connectionString)
                .Options;

            return new AppDbContext(options);
        }
    }
}