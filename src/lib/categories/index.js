import clothing from "./clothing";
import footwear from "./footwear";
import gifts from "./gifts";
import cosmetics from "./cosmetics";
import mobile from "./mobile";
import bakery from "./bakery";
import food from "./food";

export const CATEGORIES = [
  clothing,
  footwear,
  gifts,
  cosmetics,
  mobile,
  bakery,
  food,
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id) {
  return CATEGORY_MAP[id] || clothing;
}
