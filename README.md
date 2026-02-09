# Product Photo Enhancer AI (WhatsApp Bot)

End-to-end WhatsApp chatbot that enhances product images using Meta WhatsApp Cloud API and AI vision + image generation.

## Features
- Greets users and asks for a product image.
- Analyzes the image (product type, dominant colors, background).
- Suggests relevant styles based on product type.
- Generates 2–4 enhanced images with the selected style.
- Returns the images and prompts for another style or a new image.

## Architecture
- **Backend:** Node.js + Express
- **WhatsApp:** Meta Cloud API Webhook + Send API
- **AI:** OpenAI vision analysis + image generation
- **Background removal:** remove.bg (optional)
- **State:** Redis (optional) or in-memory TTL
- **Temporary storage:** `/tmp/whatsapp-media`

## Setup

### 1) Prerequisites
- Node.js 18+
- WhatsApp Cloud API credentials
- OpenAI API key
- (Optional) remove.bg API key
- (Optional) Redis URL for stateless deployments

### 2) Environment variables
Create a `.env` file with:

```
PORT=3000
WHATSAPP_TOKEN=your_whatsapp_cloud_api_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_VERIFY_TOKEN=your_webhook_verify_token
OPENAI_API_KEY=your_openai_key
OPENAI_VISION_MODEL=gpt-4o-mini
OPENAI_IMAGE_MODEL=gpt-image-1
OPENAI_IMAGE_SIZE=1024x1024
OUTPUT_IMAGE_COUNT=3
REMOVE_BG_API_KEY=optional_remove_bg_key
REDIS_URL=optional_redis_url
```

### 3) Install & run
```
npm install
npm run dev
```

Expose the webhook:
```
ngrok http 3000
```

Then configure Meta Webhooks with:
- Callback URL: `https://<ngrok>.ngrok.io/webhook`
- Verify token: same as `WHATSAPP_VERIFY_TOKEN`

### 4) WhatsApp Cloud API setup
- Add your phone number in Meta’s WhatsApp Cloud API dashboard.
- Subscribe your app to the **messages** webhook field.
- Send a test message to your WhatsApp number.

## Webhook Flow
1. User says hi → bot responds: “Hi 👋 Send a product photo and I’ll enhance it.”
2. User sends image → bot analyzes and returns style options.
3. User replies with option number → bot generates images and returns them.
4. Bot asks: “Want another style or send a new image?”

## AI Prompts
- **Vision analysis** in `src/prompts.js` uses strict JSON output for:
  - product type
  - dominant colors
  - background
  - quality notes
- **Enhancement prompt** enforces no hallucinations and preserves logos/text.

## Notes
- The bot is designed as a production-ready MVP.
- For serverless/stateless deployments, configure Redis via `REDIS_URL`.
- Temp files are stored under `/tmp/whatsapp-media` and can be cleaned by the platform.

## Project Structure
```
src/
  ai.js
  image.js
  prompts.js
  server.js
  store.js
  whatsapp.js
```
