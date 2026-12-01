using Microsoft.EntityFrameworkCore;

namespace BattleTanks_Backend.Models
{
    public enum SessionStatus
    {
        Waiting,
        InGame
    }

    public enum GameRegion
    {
        NorthAmerica,
        Europe,
        SouthAmerica
    }

    [Index(nameof(Status))]
    [Index(nameof(Region))]
    public class GameSession
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public ICollection<Player> ConnectedPlayers { get; set; } = new List<Player>();
        public string SelectedMap { get; set; } = string.Empty;
        public SessionStatus Status { get; set; } = SessionStatus.Waiting;
        public GameRegion Region { get; set; } = GameRegion.SouthAmerica;
    }
}