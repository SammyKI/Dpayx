require("dotenv").config();
const express = require("express");
const cors = require("cors");

const derivCashier = require("./routes/derivCashier");
const derivProfileRoutes = require("./routes/derivProfile");



const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/deriv", derivCashier);
app.use("/api/deriv", derivProfileRoutes);

app.listen(process.env.PORT, () => {
  console.log(`Backend running on port ${process.env.PORT}`);
});


