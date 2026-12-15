// Category 6: Cakes & Home Bakers
const bakery = {
  id: "bakery",
  name: "Cakes & Home Bakers",
  si: "කේක් සහ Home Bakers",
  description: "Birthday cakes, cupcakes, brownies, cookies & desserts",
  icon: "CakeSlice",
  option1Label: "Weights / Portions",
  option1Singular: "Weight",
  option1Placeholder: "e.g. 2.5kg",
  option1Presets: ["500g", "1kg", "1.5kg", "2kg", "Box of 6", "Box of 12"],
  option1Default: ["500g", "1kg", "2kg"],
  option2Label: "Flavours",
  option2Singular: "Flavour",
  option2Placeholder: "Flavour name",
  option2Presets: [
    { name: "Chocolate", hex: "#451a03" },
    { name: "Vanilla", hex: "#fef3c7" },
    { name: "Red Velvet", hex: "#991b1b" },
    { name: "Butterscotch", hex: "#d97706" },
    { name: "Ribbon", hex: "#f472b6" },
    { name: "Coffee", hex: "#78350f" },
  ],
  option2Default: [{ name: "Chocolate", hex: "#451a03" }],
  productNamePlaceholder: "e.g. Belgian Chocolate Fudge Cake",
  descriptionPlaceholder: "Ingredients, allergens (nuts/eggs), advance order notice (e.g. 24h)…",
  madeToOrderLabel: "Baked Fresh to Order (ඇණවුම් කළ පසු සාදා දෙනු ලැබේ)",
  madeToOrderHint: "Keep ticked for custom cakes baked fresh after the customer orders.",
  madeToOrderBadge: "Baked to Order",
  madeToOrderDefault: true,
  storefrontHeading: "Fresh Bakery Menu",
};

export default bakery;
