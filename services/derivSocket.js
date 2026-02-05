const WebSocket = require("ws");

const DERIV_WS = "wss://ws.derivws.com/websockets/v3?app_id=1089";

function connectDeriv() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(DERIV_WS);

    ws.on("open", () => {
      ws.send(
        JSON.stringify({
          authorize: process.env.DERIV_API_TOKEN,
        })
      );
    });

    ws.on("message", (msg) => {
      const data = JSON.parse(msg);
      if (data.authorize) {
        resolve(ws);
      }
      if (data.error) {
        reject(data.error);
      }
    });

    ws.on("error", reject);
  });
}

module.exports = connectDeriv;

//added
function broadcastUpdate(wsServer, payload) {
  wsServer.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(payload));
    }
  });
}

module.exports = { broadcastUpdate };

