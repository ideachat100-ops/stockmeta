// Category 2: Shoes & Footwear
const footwear = {
  id: "footwear",
  name: "Shoes & Footwear",
  si: "සපත්තු සහ සෙරෙප්පු",
  description: "Sneakers, sandals, heels, slippers & boots",
  icon: "Footprints",
  option1Label: "Shoe Sizes",
  option1Singular: "Size",
  option1Placeholder: "Size (e.g. 42)",
  option1Presets: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
  option1Default: ["38", "39", "40", "41", "42"],
  option2Label: "Colours",
  option2Singular: "Colour",
  option2Placeholder: "Colour name",
  option2Presets: [
    { name: "Black", hex: "#111827" },
    { name: "White", hex: "#ffffff" },
    { name: "Brown", hex: "#78350f" },
    { name: "Tan", hex: "#d97706" },
    { name: "Navy", hex: "#1e3a8a" },
    { name: "Beige", hex: "#e7d8b9" },
  ],
  option2Default: [{ name: "Black", hex: "#111827" }],
  productNamePlaceholder: "e.g. Classic Leather Loafers",
  descriptionPlaceholder: "Sole material, upper material, heel height, fit notes…",
  madeToOrderLabel: "Made to Order (ඕනෑම වේලාවක සාදා දිය හැක)",
  madeToOrderHint: "Tick this if you craft this pair on order without fixed stock.",
  madeToOrderBadge: "Made to Order",
  madeToOrderDefault: false,
  storefrontHeading: "Footwear Collection",
};

export default footwear;
