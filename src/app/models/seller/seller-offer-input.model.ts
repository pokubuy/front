export interface SellerOfferInput {
  readonly title: string;
  readonly description: string;
  readonly categoryId: string;
  readonly price: number;
  readonly executionDays: number;
  readonly quantityAvailable: number;
}
