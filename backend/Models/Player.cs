using Microsoft.EntityFrameworkCore;

namespace BattleTanks_Backend.Models
{
    [Index(nameof(Email), IsUnique = true)]
    public class Player
    {
        public int Id { get; set; }
        public string Username { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;

        public int GamesPlayed { get; set; }
        public int Wins { get; set; }
        public int Score { get; set; }
    }
}