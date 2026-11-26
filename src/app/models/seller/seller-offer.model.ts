import { SellerOfferInput } from './seller-offer-input.model';

export interface SellerOffer extends SellerOfferInput {
  readonly id: string;
  readonly platform: string;
  readonly image: string;
}
