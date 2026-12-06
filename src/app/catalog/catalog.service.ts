import { Injectable } from '@angular/core';
import type { CategorySlug, Product, ProductCategory } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly categories: readonly ProductCategory[] = [
    {
      slug: 'organic',
      title: 'الأسمدة العضوية',
      shortDescription: 'تعرّف على مجموعة المنتجات العضوية ومعلومات كل منتج.',
      icon: 'pi pi-leaf',
    },
    {
      slug: 'liquid',
      title: 'الأسمدة السائلة',
      shortDescription: 'استكشف فئة التركيبات السائلة المتاحة من المصنع.',
      icon: 'pi pi-tint',
    },
    {
      slug: 'suspended',
      title: 'الأسمدة المعلّقة',
      shortDescription: 'اطّلع على المنتجات المعلّقة واسأل عن تفاصيلها.',
      icon: 'pi pi-box',
    },
  ];

  // The product list stays empty until the factory approves its product data.
  // This service is the single catalog source; it can later read from the API
  // shared with the management dashboard.
  readonly products: readonly Product[] = [];

  getProducts(categorySlug?: CategorySlug): readonly Product[] {
    if (!categorySlug) return this.products;
    return this.products.filter((product) => product.categorySlug === categorySlug);
  }

  getProduct(id: string | null): Product | undefined {
    return this.products.find((product) => product.id === id);
  }
}
