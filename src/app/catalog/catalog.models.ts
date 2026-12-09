export type CategorySlug = string;

export interface ProductCategory {
  slug: CategorySlug;
  title: string;
  shortDescription: string;
  icon: string;
}

export interface Product {
  id: string;
  name: string;
  categorySlug: CategorySlug;
  summary: string;
  formula?: string;
  productLine?: string;
  imageUrl?: string;
  featured?: boolean;
}
