import ws from 'k6/ws';
import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const messagesReceived = new Counter('chat_messages_received');
const messagesSent = new Counter('chat_messages_sent');

export const options = {
  vus: 50,
  duration: '15s',
};

const HTTP_BASE = 'http://host.docker.internal:5283';
const WS_BASE = 'ws://host.docker.internal:5283';

export default function () {
  const playerId = `k6-chat-${__VU}`;

  const negotiateRes = http.post(`${HTTP_BASE}/gamehub/negotiate?negotiateVersion=1`);
  const connectionToken = JSON.parse(negotiateRes.body).connectionToken;
  const url = `${WS_BASE}/gamehub?id=${connectionToken}`;

  const res = ws.connect(url, {}, function (socket) {
    let handshakeDone = false;

    socket.on('open', function () {
      socket.send(JSON.stringify({ protocol: 'json', version: 1 }) + '\x1e');
    });

    socket.on('message', function (data) {
      const parts = data.split('\x1e').filter((p) => p.length > 0);

      parts.forEach((part) => {
        let msg;
        try {
          msg = JSON.parse(part);
        } catch (e) {
          return;
        }

        if (!handshakeDone) {
          handshakeDone = true;
          invokeHub(socket, 'JoinRoom', [playerId]);

          socket.setInterval(function () {
            invokeHub(socket, 'SendChatMessage', [playerId, playerId, 'load-test-message']);
            messagesSent.add(1);
          }, 2000);
          return;
        }

        if (msg.type === 1 && msg.target === 'ReceiveChatMessage') {
          messagesReceived.add(1);
        }
      });
    });

    socket.setTimeout(function () {
      socket.close();
    }, 15000);
  });

  check(res, { 'connected successfully': (r) => r && r.status === 101 });
}

function invokeHub(socket, methodName, args) {
  socket.send(JSON.stringify({ type: 1, target: methodName, arguments: args }) + '\x1e');
}