namespace BattleTanks_Backend.DTOs
{
    public class CreateRoomRequest
    {
        public string SelectedMap { get; set; } = "default";
        public string Region { get; set; } = "SouthAmerica";
    }

    public class JoinRoomRequest
    {
        public int PlayerId { get; set; }
    }

    public class RoomResponse
    {
        public Guid Id { get; set; }
        public string SelectedMap { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Region { get; set; } = string.Empty;
        public int PlayerCount { get; set; }
        public int MaxPlayers { get; set; }
    }
}