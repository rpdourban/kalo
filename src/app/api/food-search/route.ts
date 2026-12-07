import { NextResponse } from "next/server";
import type { FoodSearchProduct } from "@/types/kalo";

interface OffProductRaw {
  code?: string;
  product_name?: string;
  product_name_pt?: string;
  brands?: string;
  serving_quantity?: number | string;
  nutriments?: {
    "energy-kcal_100g"?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    proteins_100g?: number;
  };
}

function mapOffProduct(raw: OffProductRaw): FoodSearchProduct | null {
  const name = (raw.product_name_pt || raw.product_name || "").trim();
  const kcal = Number(raw.nutriments?.["energy-kcal_100g"]);
  if (!name || Number.isNaN(kcal) || kcal <= 0) return null;

  const serving = Number(raw.serving_quantity);
  return {
    id: raw.code || `${name}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    brand: (raw.brands || "").split(",")[0]?.trim() || "Embalado",
    servingGrams:
      !Number.isNaN(serving) && serving >= 10 && serving <= 600
        ? Math.round(serving)
        : 100,
    kcalPer100g: Math.round(kcal),
    carbsPer100g: Math.round(Number(raw.nutriments?.carbohydrates_100g) || 0),
    fatPer100g: Math.round(Number(raw.nutriments?.fat_100g) || 0),
    proteinPer100g: Math.round(Number(raw.nutriments?.proteins_100g) || 0),
    barcode: raw.code,
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  if (!q || q.length < 2) {
    return NextResponse.json({ products: [] });
  }

  try {
    const isBarcode = /^\d{8,14}$/.test(q);

    if (isBarcode) {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json?fields=code,product_name,product_name_pt,brands,serving_quantity,nutriments`,
        {
          headers: { "User-Agent": "KaloApp/1.0 (https://kalo-app-five.vercel.app)" },
          next: { revalidate: 3600 },
        }
      );
      if (!res.ok) return NextResponse.json({ products: [] });
      const data = await res.json();
      const mapped = data?.product ? mapOffProduct(data.product) : null;
      return NextResponse.json({ products: mapped ? [mapped] : [] });
    }

    const res = await fetch(
      `https://pt.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        q
      )}&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,product_name_pt,brands,serving_quantity,nutriments`,
      {
        headers: { "User-Agent": "KaloApp/1.0 (https://kalo-app-five.vercel.app)" },
        next: { revalidate: 3600 },
      }
    );

    if (!res.ok) return NextResponse.json({ products: [] });
    const data = await res.json();
    const products: FoodSearchProduct[] = Array.isArray(data?.products)
      ? data.products
          .map((item: OffProductRaw) => mapOffProduct(item))
          .filter((p: FoodSearchProduct | null): p is FoodSearchProduct => Boolean(p))
          .slice(0, 6)
      : [];

    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ products: [] });
  }
}
