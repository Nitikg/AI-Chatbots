const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");
const { analyzeImage, generateEnhancedImages } = require("./ai");
const { removeBackground, enhanceImage } = require("./image");
const { styleOptionsByType } = require("./prompts");
const { getState, setState, clearState } = require("./store");

const whatsappToken = process.env.WHATSAPP_TOKEN;
const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
const mediaDir = process.env.MEDIA_DIR || path.join("/tmp", "whatsapp-media");

if (!fs.existsSync(mediaDir)) {
  fs.mkdirSync(mediaDir, { recursive: true });
}

function getSenderId(message) {
  return message.from;
}

function getMessageText(message) {
  if (message.type === "text") {
    return message.text?.body?.trim();
  }
  if (message.type === "button") {
    return message.button?.text?.trim();
  }
  return null;
}

async function handleWebhookVerification(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === verifyToken) {
    res.status(200).send(challenge);
    return;
  }
  res.sendStatus(403);
}

async function handleWebhookEvent(req, res) {
  const entry = req.body.entry || [];
  const changes = entry.flatMap((item) => item.changes || []);
  const valueItems = changes.map((change) => change.value).filter(Boolean);

  for (const value of valueItems) {
    const messages = value.messages || [];
    for (const message of messages) {
      await handleIncomingMessage(message);
    }
  }

  res.sendStatus(200);
}

async function handleIncomingMessage(message) {
  const senderId = getSenderId(message);
  const stateKey = `wa:${senderId}`;
  const existingState = (await getState(stateKey)) || {};

  if (!existingState.step) {
    await sendText(senderId, "Hi 👋 Send a product photo and I’ll enhance it.");
    await setState(stateKey, { step: "awaiting_image" });
    return;
  }

  if (message.type === "image") {
    await handleImageMessage(senderId, message, stateKey);
    return;
  }

  const text = getMessageText(message);
  if (existingState.step === "awaiting_style" && text) {
    const selection = parseInt(text, 10);
    if (!Number.isNaN(selection)) {
      await handleStyleSelection(senderId, selection, stateKey, existingState);
      return;
    }
    await sendText(senderId, "Reply with the option number to continue.");
    return;
  }

  await sendText(senderId, "Please send a product photo to begin.");
  await setState(stateKey, { step: "awaiting_image" });
}

async function handleImageMessage(senderId, message, stateKey) {
  const mediaId = message.image?.id;
  if (!mediaId) {
    await sendText(senderId, "I couldn’t read that image. Please try again.");
    return;
  }

  await sendText(senderId, "Got it! Analyzing your product photo...");

  const imageBuffer = await downloadMedia(mediaId);
  const analysis = await analyzeImage(imageBuffer);
  const productType = analysis.product_type || "other";
  const styles = styleOptionsByType[productType] || styleOptionsByType.other;
  const optionLines = styles.map((style, index) => `${index + 1}. ${style}`).join("\n");

  const filePath = path.join(mediaDir, `${senderId}-${Date.now()}.png`);
  fs.writeFileSync(filePath, imageBuffer);

  await setState(stateKey, {
    step: "awaiting_style",
    productType,
    styles,
    filePath,
  });

  await sendText(
    senderId,
    `Detected: ${productType}. Choose a style:\n${optionLines}`
  );
}

async function handleStyleSelection(senderId, selection, stateKey, state) {
  const styleLabel = state.styles?.[selection - 1];
  if (!styleLabel) {
    await sendText(senderId, "That option is not valid. Please try again.");
    return;
  }

  await sendText(senderId, `Creating ${styleLabel} versions. Please wait...`);

  const originalBuffer = fs.readFileSync(state.filePath);
  const noBgBuffer = await removeBackground(originalBuffer);
  const enhancedBuffer = await enhanceImage(noBgBuffer);

  const count = Number.parseInt(process.env.OUTPUT_IMAGE_COUNT || "3", 10);
  const outputBuffers = await generateEnhancedImages({
    imageBuffer: enhancedBuffer,
    styleLabel,
    productType: state.productType,
    count,
  });

  for (const buffer of outputBuffers) {
    await sendImage(senderId, buffer);
  }

  await sendText(senderId, "Want another style or send a new image?");
  await clearState(stateKey);
}

async function downloadMedia(mediaId) {
  const mediaResponse = await axios.get(
    `https://graph.facebook.com/v20.0/${mediaId}`,
    {
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
      },
    }
  );

  const mediaUrl = mediaResponse.data.url;
  const imageResponse = await axios.get(mediaUrl, {
    headers: {
      Authorization: `Bearer ${whatsappToken}`,
    },
    responseType: "arraybuffer",
  });

  return Buffer.from(imageResponse.data);
}

async function sendText(to, body) {
  await axios.post(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      text: { body },
    },
    {
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
        "Content-Type": "application/json",
      },
    }
  );
}

async function sendImage(to, imageBuffer) {
  const mediaId = await uploadMedia(imageBuffer);
  await axios.post(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: { id: mediaId },
    },
    {
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
        "Content-Type": "application/json",
      },
    }
  );
}

async function uploadMedia(imageBuffer) {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", imageBuffer, {
    filename: "enhanced.png",
    contentType: "image/png",
  });

  const response = await axios.post(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/media`,
    form,
    {
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
        ...form.getHeaders(),
      },
    }
  );

  return response.data.id;
}

module.exports = {
  handleWebhookEvent,
  handleWebhookVerification,
};
