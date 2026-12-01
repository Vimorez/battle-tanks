using BattleTanks_Backend.Data;
using BattleTanks_Backend.DTOs;
using BattleTanks_Backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace BattleTanks_Backend.Services
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext database;
        private readonly IConfiguration settings;
        private readonly IRedisCacheService cacheService;
        private static readonly TimeSpan TokenLifetime = TimeSpan.FromHours(2);

        public AuthService(AppDbContext database, IConfiguration settings, IRedisCacheService cacheService)
        {
            this.database = database;
            this.settings = settings;
            this.cacheService = cacheService;
        }

        public async Task<AuthResponse?> RegisterAsync(RegisterRequest request)
        {
            var emailAlreadyUsed = await database.Players.AnyAsync(player => player.Email == request.Email);
            if (emailAlreadyUsed)
            {
                return null;
            }

            var newPlayer = new Player
            {
                Username = request.Username,
                Email = request.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
            };

            database.Players.Add(newPlayer);
            await database.SaveChangesAsync();

            var token = CreateJwtToken(newPlayer);
            await cacheService.SaveSessionAsync(token, newPlayer.Id.ToString(), TokenLifetime);

            return new AuthResponse
            {
                Token = token,
                Username = newPlayer.Username
            };
        }

        public async Task<AuthResponse?> LoginAsync(LoginRequest request)
        {
            var existingPlayer = await database.Players
                .AsNoTracking()
                .FirstOrDefaultAsync(player => player.Email == request.Email);
            if (existingPlayer == null)
            {
                return null;
            }

            var passwordIsCorrect = BCrypt.Net.BCrypt.Verify(request.Password, existingPlayer.PasswordHash);
            if (!passwordIsCorrect)
            {
                return null;
            }

            var token = CreateJwtToken(existingPlayer);
            await cacheService.SaveSessionAsync(token, existingPlayer.Id.ToString(), TokenLifetime);

            return new AuthResponse
            {
                Token = token,
                Username = existingPlayer.Username
            };
        }

        private string CreateJwtToken(Player player)
        {
            var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings["Jwt:Key"]!));
            var signingCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, player.Id.ToString()),
                new Claim(ClaimTypes.Name, player.Username)
            };

            var token = new JwtSecurityToken(
                issuer: settings["Jwt:Issuer"],
                audience: settings["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.Add(TokenLifetime),
                signingCredentials: signingCredentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}