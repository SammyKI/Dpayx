

const express = require("express");
const WebSocket = require("ws");

const router = express.Router();

// Your Deriv WebSocket endpoint
const DERIV_WS_URL = "wss://ws.derivws.com/websockets/v3?app_id=1089";

/**
 * Helper: Fetch Deriv profile data using ONE socket session
 * Flow:
 * 1) authorize
 * 2) get_settings
 * 3) balance
 */
function fetchDerivProfile(token) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(DERIV_WS_URL);

    const timeout = setTimeout(() => {
      try {
        ws.close();
      } catch (e) {}
      reject(new Error("Deriv WS timeout (12s). Please try again."));
    }, 12000);

    const output = {
      authorize: null,
      settings: null,
      balance: null,
    };

    ws.on("open", () => {
      ws.send(JSON.stringify({ authorize: token }));
    });

    ws.on("message", (data) => {
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch (err) {
        clearTimeout(timeout);
        try {
          ws.close();
        } catch (e) {}
        return reject(new Error("Invalid JSON received from Deriv"));
      }

      // Handle Deriv errors
      if (msg.error) {
        clearTimeout(timeout);
        try {
          ws.close();
        } catch (e) {}
        return reject(new Error(msg.error.message || "Deriv API error"));
      }

      // 1) Authorized
      if (msg.msg_type === "authorize") {
        output.authorize = msg.authorize;
        ws.send(JSON.stringify({ get_settings: 1 }));
        return;
      }

      // 2) Settings
      if (msg.msg_type === "get_settings") {
        output.settings = msg.get_settings;
        ws.send(JSON.stringify({ balance: 1, subscribe: 0 }));
        return;
      }

      // 3) Balance
      if (msg.msg_type === "balance") {
        output.balance = msg.balance;

        clearTimeout(timeout);
        try {
          ws.close();
        } catch (e) {}

        return resolve(output);
      }
    });

    ws.on("error", (err) => {
      clearTimeout(timeout);
      try {
        ws.close();
      } catch (e) {}
      reject(err);
    });

    ws.on("close", () => {
      // socket closed normally
    });
  });
}

/**
 * GET /api/deriv/profile
 * Uses backend token stored securely in .env
 */
router.get("/profile", async (req, res) => {
  try {
    const token = process.env.DERIV_API_TOKEN;

    if (!token || token.toString().trim().length < 5) {
      return res.status(500).json({
        success: false,
        message: "DERIV_API_TOKEN missing/invalid in backend .env",
      });
    }

    const result = await fetchDerivProfile(token.toString().trim());

    const name =
      result.authorize?.fullname ||
      result.authorize?.first_name ||
      "Deriv User";

    const loginid = result.authorize?.loginid || "---";
    const email = result.authorize?.email || null;
    const currency = result.authorize?.currency || "USD";

    // Deriv settings sometimes has different keys depending on account type
    const country =
      result.settings?.country ||
      result.authorize?.country ||
      null;

    const phone =
      result.settings?.phone ||
      result.settings?.phone_number ||
      null;

    return res.json({
      success: true,
      profile: {
        name,
        loginid,
        email,
        currency,
        country,
        phone,
      },
      settings: result.settings,
      balance: result.balance,
    });
  } catch (err) {
    console.error("Deriv profile error:", err.message || err);

    return res.status(500).json({
      success: false,
      message: err.message || "Failed to fetch Deriv profile",
    });
  }
});

module.exports = router;

