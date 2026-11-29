export type ProductCategory = "matcha" | "coffee";

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  price: string;
  description: string;
  image: string;
  accent: string;
};

export const products: Product[] = [
  {
    id: "matcha-latte",
    name: "Matcha Latte",
    category: "matcha",
    price: "Rp 15K",
    description: "Matcha stone-ground, susu segar, manis yang tenang.",
    image: "/asset/Matcha-Latte.png",
    accent: "#8fa36b",
  },
  {
    id: "matcha-caramel",
    name: "Matcha Caramel",
    category: "matcha",
    price: "Rp 15k",
    description: "Matcha pekat bertemu caramel asin yang lembut.",
    image: "/asset/Matcha-Caramel.png",
    accent: "#c69a5a",
  },
  {
    id: "matcha-oreo",
    name: "Matcha Oreo",
    category: "matcha",
    price: "Rp 17k",
    description: "Matcha creamy, remahan oreo, sedikit nakal.",
    image: "/asset/Matcha-oreo.png",
    accent: "#8f9b78",
  },
  {
    id: "matcha-sea-salt",
    name: "Matcha Sea Salt",
    category: "matcha",
    price: "Rp 17K",
    description: "Matcha lembut dengan lapisan sea salt yang tipis.",
    image: "/asset/Matcha-SeaSalt.png",
    accent: "#a9b88e",
  },
  {
    id: "matcha-strawberry",
    name: "Matcha Strawberry",
    category: "matcha",
    price: "Rp 15K",
    description: "Matcha dan stroberi, asam manis yang segar.",
    image: "/asset/Matcha-Strobery.png",
    accent: "#c07a78",
  },
  {
    id: "americano",
    name: "Americano",
    category: "coffee",
    price: "Rp 7K",
    description: "Espresso dingin, bersih, tanpa kompromi.",
    image: "/asset/Americano.png",
    accent: "#9a6b4a",
  },
  {
    id: "aren-latte",
    name: "Aren Latte",
    category: "coffee",
    price: "Rp 10K",
    description: "Espresso, susu, dan gula aren yang dalam.",
    image: "/asset/Aren-latte.png",
    accent: "#b98a58",
  },
  {
    id: "kopi-susu",
    name: "Kopi Susu",
    category: "coffee",
    price: "Rp 9K",
    description: "Kopi susu klasik, pekat dan nyaman.",
    image: "/asset/Kopi Susu.png",
    accent: "#8c6248",
  },
];
