using BattleTanks_Backend.DTOs;

namespace BattleTanks_Backend.Services
{
    public interface IRoomService
    {
        Task<List<RoomResponse>> GetRoomsAsync();
        Task<RoomResponse> CreateRoomAsync(CreateRoomRequest request);
        Task<RoomJoinResult> JoinRoomAsync(Guid roomId, JoinRoomRequest request);
    }

    public class RoomJoinResult
    {
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public RoomResponse? Room { get; set; }
    }
}