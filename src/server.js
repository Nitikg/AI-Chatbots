require("dotenv").config();

const express = require("express");
const { handleWebhookEvent, handleWebhookVerification } = require("./whatsapp");

const app = express();
const port = process.env.PORT || 3000;

app.get("/webhook", handleWebhookVerification);
app.post("/webhook", express.json({ limit: "10mb" }), handleWebhookEvent);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Product Photo Enhancer AI listening on port ${port}`);
});
