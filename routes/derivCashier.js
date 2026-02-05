const express = require("express");
const { v4: uuid } = require("uuid");

const { agentDeposit, agentWithdraw } = require("../services/paymentAgent");
const { initiateMpesa, payoutMpesa } = require("../services/mpesaService");
const { usdToKes } = require("../utils/currency");

const router = express.Router();

router.post("/cashier", async (req, res) => {
  try {
    const { type, amount, phone } = req.body;

    // BASIC VALIDATION
    if (!type || !amount || !phone) {
      return res.status(400).json({
        error: "type, amount and phone are required",
      });
    }

    if (!["deposit", "withdraw"].includes(type)) {
      return res.status(400).json({
        error: "Invalid transaction type",
      });
    }

    const txId = uuid();
    const kes = usdToKes(amount);

    console.log("Cashier request:", { type, amount, phone });
    console.log("Converted to KES:", kes);

   if (type === "deposit") {
  const mpesaResponse = await initiateMpesa(kes, phone); 
  if (mpesaResponse.ResponseCode !== "0") {
    throw new Error(mpesaResponse.errorMessage || "MPESA STK Push failed");
  }
  await agentDeposit(amount);
}

    if (type === "withdraw") {
      await agentWithdraw(amount);
      await payoutMpesa(kes, phone);
    }

    return res.json({
      success: true,
      txId,
      url: `https://YOUR_DOMAIN.com/mpesa/checkout?tx=${txId}&status=success`,
    });
  } catch (err) {
    console.error("Cashier error:", err.message);

    return res.status(500).json({
      success: false,
      error: err.message,
      url: `https://YOUR_DOMAIN.com/mpesa/checkout?status=fail`,
    });
  }
});



module.exports = router;
