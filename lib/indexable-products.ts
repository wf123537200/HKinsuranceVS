// Single source of truth for product pages that may be indexed.

import {
  getAllProductVectors,
  type ProductVectorV24,
} from "./product-vector-registry";
import { isNonIndexableProduct } from "./product-redirects";

export function isIndexableVector(vector: ProductVectorV24): boolean {
  return !isNonIndexableProduct(vector.base.slug);
}

export async function getIndexableProductVectors(): Promise<ProductVectorV24[]> {
  return (await getAllProductVectors()).filter(isIndexableVector);
}

export async function getIndexableProductSlugs(): Promise<string[]> {
  return (await getIndexableProductVectors()).map((v) => v.base.slug);
}
