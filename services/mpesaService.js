


const axios = require("axios");
const base64 = require("base-64");

const { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL } = process.env;

// Step 1: Get OAuth token
async function getMpesaToken() {
  const auth = base64.encode(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`);
  const url = "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"; // Sandbox
  const { data } = await axios.get(url, {
    headers: { Authorization: `Basic ${auth}` },
  });
  return data.access_token;
}

// Step 2: Initiate STK Push
async function initiateMpesa(amount, phone) {
  try {
    const token = await getMpesaToken();
    const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14); // YYYYMMDDHHMMSS
    const password = Buffer.from(MPESA_SHORTCODE + MPESA_PASSKEY + timestamp).toString("base64");

    const payload = {
      BusinessShortCode: MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: MPESA_CALLBACK_URL,
      AccountReference: "PayFlux",
      TransactionDesc: "Payment for services",
    };

    const { data } = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      payload,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return data;
  } catch (error) {
    console.error("MPESA STK Push error:", error.response?.data || error.message);
    return { success: false, error: error.response?.data || error.message };
  }
}

// Step 3: Payout (optional, for withdrawals)
async function payoutMpesa(amount, phone) {
  // Later implement B2C Payout API if needed
  return { success: true };
}

module.exports = { initiateMpesa, payoutMpesa };


