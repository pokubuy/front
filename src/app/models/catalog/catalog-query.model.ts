export type CatalogSort = 'price-asc' | 'price-desc' | 'newest';

export interface CatalogQuery {
  readonly search?: string;
  readonly categoryId?: string;
  readonly favoriteIds?: readonly string[];
  readonly sort?: CatalogSort;
  readonly page?: number;
}
