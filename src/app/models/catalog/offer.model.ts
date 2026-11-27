export interface CatalogListing {
  readonly id: string;
  readonly sellerId: string;
  readonly categoryId: string;
  readonly categoryName: string | null;
  readonly title: string;
  readonly description: string;
  readonly price: number;
  readonly currency: string;
  readonly executionDays: number;
  readonly quantityAvailable: number;
  readonly publishedAt: string | null;
}

export interface Offer extends CatalogListing {
  readonly image: string;
  readonly sellerName: string;
}

export interface SellerNameResponse {
  readonly sellerId: string;
  readonly name: string;
}
