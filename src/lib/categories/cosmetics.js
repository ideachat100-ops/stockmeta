// Category 4: Cosmetics & Skincare
const cosmetics = {
  id: "cosmetics",
  name: "Cosmetics & Skincare",
  si: "රූපලාවණ්‍ය සහ Skincare",
  description: "Creams, serums, perfumes, lipsticks & beauty products",
  icon: "Sparkles",
  option1Label: "Volumes / Sizes",
  option1Singular: "Volume",
  option1Placeholder: "e.g. 75ml",
  option1Presets: ["15ml", "30ml", "50ml", "100ml", "200ml", "Full Set"],
  option1Default: ["30ml", "50ml", "100ml"],
  option2Label: "Shades / Variants",
  option2Singular: "Shade",
  option2Placeholder: "Shade or scent",
  option2Presets: [
    { name: "Original", hex: "#f8fafc" },
    { name: "Natural", hex: "#e7d8b9" },
    { name: "Rose", hex: "#f43f5e" },
    { name: "Aloe", hex: "#10b981" },
    { name: "Vitamin C", hex: "#f59e0b" },
    { name: "Charcoal", hex: "#1f2937" },
  ],
  option2Default: [{ name: "Original", hex: "#f8fafc" }],
  productNamePlaceholder: "e.g. Brightening Vitamin C Serum",
  descriptionPlaceholder: "Ingredients, skin type suitability, how to use, shelf life…",
  madeToOrderLabel: "Made to Order (Small Batch)",
  madeToOrderHint: "Tick if you prepare fresh batches on order without fixed stock.",
  madeToOrderBadge: "Fresh Batch",
  madeToOrderDefault: false,
  storefrontHeading: "Beauty & Care",
};

export default cosmetics;
