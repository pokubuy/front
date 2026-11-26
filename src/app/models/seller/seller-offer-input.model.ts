export interface SellerOfferInput {
  readonly title: string;
  readonly description: string;
  readonly categoryId: string;
  readonly subcategoryId: string;
  readonly price: number;
  readonly deliveryMinutes: number;
  readonly quantity: number;
  readonly images: readonly string[];
}
