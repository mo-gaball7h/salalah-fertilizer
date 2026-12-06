import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { CategorySlug } from '../../catalog/catalog.models';
import { CatalogService } from '../../catalog/catalog.service';

type ProductFilter = CategorySlug | 'all';

@Component({
  selector: 'app-products-page',
  imports: [RouterLink],
  templateUrl: './products-page.html',
  styleUrl: './products-page.scss',
})
export class ProductsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalog = inject(CatalogService);
  protected readonly categories = this.catalog.categories;
  protected readonly selectedFilter = signal<ProductFilter>('all');
  protected readonly visibleProducts = computed(() =>
    this.selectedFilter() === 'all'
      ? this.catalog.getProducts()
      : this.catalog.getProducts(this.selectedFilter() as CategorySlug),
  );

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const slug = params.get('category');
      this.selectedFilter.set(this.isCategorySlug(slug) ? slug : 'all');
    });
  }

  protected chooseFilter(filter: ProductFilter): void {
    this.selectedFilter.set(filter);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: filter === 'all' ? null : filter },
      queryParamsHandling: 'merge',
    });
  }

  protected categoryTitle(slug: CategorySlug): string {
    return this.categories.find((category) => category.slug === slug)?.title ?? '';
  }

  private isCategorySlug(value: string | null): value is CategorySlug {
    return this.categories.some((category) => category.slug === value);
  }
}
