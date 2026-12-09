import { Injectable } from '@angular/core';
import type { CategorySlug, Product, ProductCategory } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly categories: readonly ProductCategory[] = [];

  // The dashboard/API will provide the approved catalog when it is ready.
  readonly products: readonly Product[] = [];

  getProducts(categorySlug?: CategorySlug): readonly Product[] {
    if (!categorySlug) return this.products;
    return this.products.filter((product) => product.categorySlug === categorySlug);
  }

  getProduct(id: string | null): Product | undefined {
    return this.products.find((product) => product.id === id);
  }
}
