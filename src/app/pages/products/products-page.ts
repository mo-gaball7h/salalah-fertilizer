import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../catalog/catalog.service';
import type { CategorySlug, Product } from '../../catalog/catalog.models';
import { companyLinks } from '../../shared/company-links';

@Component({
  selector: 'app-products-page',
  imports: [RouterLink],
  templateUrl: './products-page.html',
})
export class ProductsPage {
  private readonly catalog = inject(CatalogService);

  readonly companyLinks = companyLinks;
  readonly categories = this.catalog.categories;
  readonly products = this.catalog.products;
  readonly selectedCategory = signal<CategorySlug | 'all'>('all');
  readonly filteredProducts = computed(() => {
    const selected = this.selectedCategory();
    return selected === 'all'
      ? this.products
      : this.products.filter((product) => product.categorySlug === selected);
  });

  inquiryLink(product?: Product): string {
    const message = product
      ? `مرحبًا، أود الاستفسار عن منتج ${product.name}.`
      : 'مرحبًا، أود الاستفسار عن منتجات صلاله الخضراء.';
    return `${this.companyLinks.whatsapp}?text=${encodeURIComponent(message)}`;
  }

  categoryTitle(slug: CategorySlug): string {
    return this.categories.find((category) => category.slug === slug)?.title ?? 'منتجات صلاله الخضراء';
  }
}
