export type Product = "Oignons" | "Tomates" | "Carottes" | "Poivrons";
export type Lot = {
  id: string;
  product: Product;
  variety: string;
  region: string;
  town: string;
  producer: string;
  declaredKg: number;
  verifiedKg: number;
  reservedKg: number;
  pricePerKg: number;
  minimumKg: number;
  status: "verified" | "declared";
  image: string;
  harvest: string;
};

// Fixtures publiques de démonstration : aucune disponibilité ni aucun prix réel.
export const demoLots: Lot[] = [
  {
    id: "LOT-001",
    product: "Oignons",
    variety: "Violet de Galmi",
    region: "Thiès",
    town: "Mboro",
    producer: "Moussa Ndiaye",
    declaredKg: 2000,
    verifiedKg: 2000,
    reservedKg: 500,
    pricePerKg: 350,
    minimumKg: 50,
    status: "verified",
    image: "",
    harvest: "Récolte récente",
  },
  {
    id: "LOT-002",
    product: "Tomates",
    variety: "Tomate fraîche",
    region: "Saint-Louis",
    town: "Gandon",
    producer: "Aminata Diop",
    declaredKg: 800,
    verifiedKg: 800,
    reservedKg: 0,
    pricePerKg: 500,
    minimumKg: 25,
    status: "verified",
    image: "/images/tomates.webp",
    harvest: "Récolte récente",
  },
  {
    id: "LOT-003",
    product: "Carottes",
    variety: "Carotte de table",
    region: "Thiès",
    town: "Notto Gouye Diama",
    producer: "Fatou Fall",
    declaredKg: 1200,
    verifiedKg: 1200,
    reservedKg: 200,
    pricePerKg: 400,
    minimumKg: 50,
    status: "verified",
    image: "/images/carottes.webp",
    harvest: "Récolte récente",
  },
  {
    id: "LOT-004",
    product: "Poivrons",
    variety: "Poivron vert",
    region: "Dakar",
    town: "Sangalkam",
    producer: "Omar Sarr",
    declaredKg: 350,
    verifiedKg: 350,
    reservedKg: 50,
    pricePerKg: 650,
    minimumKg: 20,
    status: "verified",
    image: "/images/poivrons.webp",
    harvest: "Récolte récente",
  },
  {
    id: "LOT-005",
    product: "Tomates",
    variety: "Tomate fraîche",
    region: "Thiès",
    town: "Mboro",
    producer: "Moussa Ndiaye",
    declaredKg: 600,
    verifiedKg: 0,
    reservedKg: 0,
    pricePerKg: 500,
    minimumKg: 25,
    status: "declared",
    image: "/images/tomates.webp",
    harvest: "À vérifier",
  },
];
export const catalogLots = demoLots.filter(
  (lot) => lot.status === "verified" && lot.verifiedKg > lot.reservedKg,
);
export const ownLots = demoLots.filter((lot) => lot.producer === "Moussa Ndiaye");
export const availableKg = (lot: Lot) =>
  Math.max(0, Math.round(lot.verifiedKg * 1000) - Math.round(lot.reservedKg * 1000)) / 1000;
export const products: Product[] = ["Oignons", "Tomates", "Carottes", "Poivrons"];
