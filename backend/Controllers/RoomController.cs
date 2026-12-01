using BattleTanks_Backend.DTOs;
using BattleTanks_Backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace BattleTanks_Backend.Controllers
{
    [ApiController]
    [Route("api/room")]
    public class RoomController : ControllerBase
    {
        private readonly IRoomService roomService;

        public RoomController(IRoomService roomService)
        {
            this.roomService = roomService;
        }

        [HttpGet]
        public async Task<IActionResult> GetRooms()
        {
            var rooms = await roomService.GetRoomsAsync();
            return Ok(rooms);
        }

        [HttpPost]
        public async Task<IActionResult> CreateRoom(CreateRoomRequest request)
        {
            var room = await roomService.CreateRoomAsync(request);
            return Ok(room);
        }

        [HttpPut("{id}/join")]
        public async Task<IActionResult> JoinRoom(Guid id, JoinRoomRequest request)
        {
            var result = await roomService.JoinRoomAsync(id, request);

            if (!result.Success)
            {
                if (result.ErrorMessage == "Room not found." || result.ErrorMessage == "Player not found.")
                {
                    return NotFound(new { message = result.ErrorMessage });
                }
                return BadRequest(new { message = result.ErrorMessage });
            }

            return Ok(result.Room);
        }
    }
}