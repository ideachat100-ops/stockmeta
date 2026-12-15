// Category 7: Homemade Food & Spices
const food = {
  id: "food",
  name: "Homemade Food & Spices",
  si: "ආහාර, කුළුබඩු සහ Tea",
  description: "Spices, pickles, Ceylon tea, snacks & organic foods",
  icon: "UtensilsCrossed",
  option1Label: "Pack Weights",
  option1Singular: "Pack",
  option1Placeholder: "e.g. 750g",
  option1Presets: ["100g", "250g", "500g", "1kg", "Bottle", "Family Pack"],
  option1Default: ["250g", "500g", "1kg"],
  option2Label: "Varieties / Spice Level",
  option2Singular: "Variety",
  option2Placeholder: "Variety / spice level",
  option2Presets: [
    { name: "Standard", hex: "#92400e" },
    { name: "Mild", hex: "#f59e0b" },
    { name: "Spicy", hex: "#dc2626" },
    { name: "Organic", hex: "#15803d" },
    { name: "Roasted", hex: "#451a03" },
  ],
  option2Default: [{ name: "Standard", hex: "#92400e" }],
  productNamePlaceholder: "e.g. Pure Ceylon Cinnamon Powder",
  descriptionPlaceholder: "Origin, ingredients, packaging type, expiry/storage instructions…",
  madeToOrderLabel: "Prepared Fresh to Order",
  madeToOrderHint: "Tick if you prepare/pack this item fresh on order.",
  madeToOrderBadge: "Freshly Packed",
  madeToOrderDefault: false,
  storefrontHeading: "Food & Pantry",
};

export default food;
