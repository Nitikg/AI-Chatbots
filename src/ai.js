const axios = require("axios");
const FormData = require("form-data");
const { visionAnalysisPrompt, buildEnhancementPrompt } = require("./prompts");

const openaiBaseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
const openaiApiKey = process.env.OPENAI_API_KEY;

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${openaiApiKey}`,
  };
}

async function analyzeImage(imageBuffer) {
  const response = await axios.post(
    `${openaiBaseUrl}/chat/completions`,
    {
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: visionAnalysisPrompt,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this product image.",
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${imageBuffer.toString("base64")}`,
              },
            },
          ],
        },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    },
    {
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
    }
  );

  const content = response.data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No analysis content returned from OpenAI.");
  }
  return JSON.parse(content);
}

async function generateEnhancedImages({ imageBuffer, styleLabel, productType, count }) {
  const prompt = buildEnhancementPrompt({ productType, styleLabel });
  const form = new FormData();
  form.append("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-1");
  form.append("prompt", prompt);
  form.append("image", imageBuffer, {
    filename: "product.png",
    contentType: "image/png",
  });
  form.append("n", String(count));
  form.append("size", process.env.OPENAI_IMAGE_SIZE || "1024x1024");

  const response = await axios.post(`${openaiBaseUrl}/images/edits`, form, {
    headers: {
      ...getAuthHeaders(),
      ...form.getHeaders(),
    },
  });

  const data = response.data.data || [];
  return data.map((item) => Buffer.from(item.b64_json, "base64"));
}

module.exports = {
  analyzeImage,
  generateEnhancedImages,
};
