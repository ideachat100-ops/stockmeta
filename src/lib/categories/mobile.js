// Category 5: Mobile Accessories & Gadgets
const mobile = {
  id: "mobile",
  name: "Mobile Accessories & Gadgets",
  si: "දුරකථන උපාංග සහ Gadgets",
  description: "Phone cases, tempered glass, chargers, cables & earbuds",
  icon: "Smartphone",
  option1Label: "Phone Models / Specs",
  option1Singular: "Model",
  option1Placeholder: "Add phone model",
  option1Presets: ["Universal", "iPhone 13", "iPhone 14", "iPhone 15", "iPhone 16", "Samsung S24", "Samsung A55", "Redmi Note 13"],
  option1Default: ["iPhone 14", "iPhone 15", "Samsung S24"],
  option2Label: "Colours / Finishes",
  option2Singular: "Colour",
  option2Placeholder: "Colour / finish",
  option2Presets: [
    { name: "Black", hex: "#111827" },
    { name: "Clear", hex: "#e2e8f0" },
    { name: "Midnight Blue", hex: "#1e3a8a" },
    { name: "Titanium", hex: "#64748b" },
    { name: "Red", hex: "#dc2626" },
    { name: "Purple", hex: "#7c3aed" },
  ],
  option2Default: [{ name: "Black", hex: "#111827" }],
  productNamePlaceholder: "e.g. MagSafe Matte Shockproof Case",
  descriptionPlaceholder: "Compatible models, wattage/speed, warranty period, box contents…",
  madeToOrderLabel: "Custom Printed Case / On Order",
  madeToOrderHint: "Tick if you print or source this item on demand.",
  madeToOrderBadge: "On Order",
  madeToOrderDefault: false,
  storefrontHeading: "Gadgets & Accessories",
};

export default mobile;
