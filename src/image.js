const axios = require("axios");
const sharp = require("sharp");

async function removeBackground(imageBuffer) {
  if (!process.env.REMOVE_BG_API_KEY) {
    return imageBuffer;
  }

  const response = await axios.post(
    "https://api.remove.bg/v1.0/removebg",
    imageBuffer,
    {
      headers: {
        "X-Api-Key": process.env.REMOVE_BG_API_KEY,
        "Content-Type": "application/octet-stream",
      },
      params: {
        size: "auto",
        type: "product",
      },
      responseType: "arraybuffer",
    }
  );

  return Buffer.from(response.data);
}

async function enhanceImage(imageBuffer) {
  return sharp(imageBuffer)
    .modulate({ brightness: 1.05, saturation: 1.05 })
    .sharpen()
    .toBuffer();
}

module.exports = {
  removeBackground,
  enhanceImage,
};
