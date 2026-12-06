import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CategorySlug, Product } from '../../catalog/catalog.models';
import { CatalogService } from '../../catalog/catalog.service';

@Component({
  selector: 'app-product-detail-page',
  imports: [RouterLink],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.scss',
})
export class ProductDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  protected readonly product = signal<Product | undefined>(undefined);

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.product.set(this.catalog.getProduct(params.get('id')));
    });
  }

  protected categoryTitle(slug: CategorySlug): string {
    return this.catalog.categories.find((category) => category.slug === slug)?.title ?? '';
  }
}
