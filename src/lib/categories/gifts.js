// Category 3: Custom Gifts & Print Shop
const gifts = {
  id: "gifts",
  name: "Custom Gifts & Print Shop",
  si: "තෑගි භාණ්ඩ සහ Print Shop",
  description: "Mugs, photo frames, gift hampers, keytags & custom prints",
  icon: "Gift",
  option1Label: "Sizes / Editions",
  option1Singular: "Edition",
  option1Placeholder: "Custom edition",
  option1Presets: ["Standard", "Small", "Medium", "Large", "Gift Box", "Couple Set"],
  option1Default: ["Standard", "Gift Box"],
  option2Label: "Colours / Styles",
  option2Singular: "Style",
  option2Placeholder: "Style or colour",
  option2Presets: [
    { name: "Classic White", hex: "#ffffff" },
    { name: "Matte Black", hex: "#111827" },
    { name: "Gold", hex: "#d97706" },
    { name: "Rose Pink", hex: "#f43f5e" },
    { name: "Kraft Brown", hex: "#92400e" },
  ],
  option2Default: [{ name: "Classic White", hex: "#ffffff" }],
  productNamePlaceholder: "e.g. Custom Photo Magic Mug",
  descriptionPlaceholder: "Dimensions, customization instructions, gift wrapping details…",
  madeToOrderLabel: "Customize / Print on Demand (ඕනෑම වේලාවක සාදා දිය හැක)",
  madeToOrderHint: "Recommended for custom-printed gifts made after the customer orders.",
  madeToOrderBadge: "Custom Made",
  madeToOrderDefault: true,
  storefrontHeading: "Gift Catalog",
};

export default gifts;
