const visionAnalysisPrompt = `You are a product photography analyst. Look at the image and return JSON only with:
- product_type: one of [clothing, food, cosmetic, gadget, furniture, jewelry, other]
- dominant_colors: array of 2-5 color words
- background: short description of the background
- quality_notes: short notes about lighting, sharpness, or issues
Ensure output is strict JSON with double quotes.`;

const styleOptionsByType = {
  clothing: ["White studio", "Lifestyle indoor", "Outdoor natural"],
  food: ["Dark moody", "Bright restaurant", "Flat lay"],
  cosmetic: ["Luxury marble", "Pastel", "Minimal clean"],
  gadget: ["Tech studio", "Dark gradient", "Lifestyle desk"],
  furniture: ["Bright airy", "Warm interior", "Minimal showroom"],
  jewelry: ["Luxury velvet", "Minimal white", "Soft bokeh"],
  other: ["White studio", "Minimal clean", "Lifestyle"],
};

function buildEnhancementPrompt({ productType, styleLabel }) {
  return `You are a product photo retoucher. Create a realistic product image based on the input product photo.
Requirements:
- Keep the product shape, logo, and text intact.
- Do not add extra objects or props.
- Use the style: ${styleLabel}.
- Improve lighting, sharpness, and overall professional look.
- Keep colors accurate to the original product.
- No hallucinated objects or distortions.`;
}

module.exports = {
  visionAnalysisPrompt,
  styleOptionsByType,
  buildEnhancementPrompt,
};
