const connectDeriv = require("./derivSocket");

async function agentDeposit(amount) {
  const ws = await connectDeriv();

  ws.send(
    JSON.stringify({
      paymentagent_deposit: 1,
      amount,
      currency: "USD",
      paymentagent_loginid: process.env.DERIV_PAYMENT_AGENT_ID,
    })
  );
}

async function agentWithdraw(amount) {
  const ws = await connectDeriv();

  ws.send(
    JSON.stringify({
      paymentagent_withdraw: 1,
      amount,
      currency: "USD",
      paymentagent_loginid: process.env.DERIV_PAYMENT_AGENT_ID,
    })
  );
}

//added
async function saveTransaction(tx) {
  // Save to DB (Mongo / Postgres / MySQL)
}

async function getTransactions(userId) {
  return db.transactions.find({ userId }).sort({ createdAt: -1 });
}

async function exportTransactionsCSV(userId) {
  const txs = await getTransactions(userId);
  return convertToCSV(txs);
}

module.exports = {
  saveTransaction,
  getTransactions,
  exportTransactionsCSV
};


module.exports = { agentDeposit, agentWithdraw };
