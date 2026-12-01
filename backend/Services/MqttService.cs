using MQTTnet;
using MQTTnet.Client;
using MQTTnet.Protocol;
using System.Text;

namespace BattleTanks_Backend.Services
{
    public interface IMqttService
    {
        Task PublishBlockDestroyedAsync(int row, int col);
        Task PublishPowerUpSpawnedAsync(int row, int col);
        Task PublishPowerUpCollectedAsync(string playerId);
        Task PublishPlayerHitAsync(string playerId, int amount);
        Task PublishGameEndedAsync(string winnerId);
    }

    public class MqttService : IMqttService, IAsyncDisposable
    {
        private readonly IMqttClient client;
        private readonly IEventHistoryService eventHistoryService;
        private bool isConnected = false;

        public MqttService(IEventHistoryService eventHistoryService)
        {
            this.eventHistoryService = eventHistoryService;
            var clientBuilder = new MqttFactory();
            client = clientBuilder.CreateMqttClient();

            client.ApplicationMessageReceivedAsync += async e =>
            {
                var topic = e.ApplicationMessage.Topic;
                var payload = Encoding.UTF8.GetString(e.ApplicationMessage.PayloadSegment);
                await eventHistoryService.AddEventAsync(topic, payload);
            };
        }

        private async Task EnsureConnectedAsync()
        {
            if (isConnected)
            {
                return;
            }

            var options = new MqttClientOptionsBuilder()
                .WithTcpServer("localhost", 1883)
                .WithClientId("battletanks-backend")
                .Build();

            await client.ConnectAsync(options);
            await client.SubscribeAsync("battletanks/#");
            isConnected = true;
        }

        private async Task PublishMessageAsync(string topic, string jsonPayload, MqttQualityOfServiceLevel qos)
        {
            await EnsureConnectedAsync();

            var message = new MqttApplicationMessageBuilder()
                .WithTopic(topic)
                .WithPayload(jsonPayload)
                .WithQualityOfServiceLevel(qos)
                .Build();

            await client.PublishAsync(message);
        }

        public Task PublishBlockDestroyedAsync(int row, int col)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var payload = System.Text.Json.JsonSerializer.Serialize(new { row, col, sentAtMs });
            return PublishMessageAsync("battletanks/block-destroyed", payload, MqttQualityOfServiceLevel.AtMostOnce);
        }

        public Task PublishPowerUpSpawnedAsync(int row, int col)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var payload = System.Text.Json.JsonSerializer.Serialize(new { row, col, sentAtMs });
            return PublishMessageAsync("battletanks/powerup/spawned", payload, MqttQualityOfServiceLevel.AtMostOnce);
        }

        public Task PublishPowerUpCollectedAsync(string playerId)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var payload = System.Text.Json.JsonSerializer.Serialize(new { playerId, sentAtMs });
            return PublishMessageAsync("battletanks/powerup/collected", payload, MqttQualityOfServiceLevel.AtLeastOnce);
        }

        public Task PublishPlayerHitAsync(string playerId, int amount)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var payload = System.Text.Json.JsonSerializer.Serialize(new { playerId, amount, sentAtMs });
            return PublishMessageAsync("battletanks/collision/player-hit", payload, MqttQualityOfServiceLevel.AtLeastOnce);
        }

        public Task PublishGameEndedAsync(string winnerId)
        {
            var sentAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var payload = System.Text.Json.JsonSerializer.Serialize(new { winnerId, sentAtMs });
            return PublishMessageAsync("battletanks/game/ended", payload, MqttQualityOfServiceLevel.ExactlyOnce);
        }

        public async ValueTask DisposeAsync()
        {
            if (isConnected)
            {
                await client.DisconnectAsync();
            }
            client.Dispose();
        }
    }
}