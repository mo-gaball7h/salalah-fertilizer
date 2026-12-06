export type CategorySlug = 'organic' | 'liquid' | 'suspended';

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
  imageUrl?: string;
  featured?: boolean;
}
