import { SellerOfferInput } from './seller-offer-input.model';

export const listingStatusLabels = {
  DRAFT: 'Черновик',
  ON_MODERATION: 'На модерации',
  ACTIVE: 'Опубликована',
  PAUSED: 'На паузе',
  REJECTED: 'Отклонена',
  ARCHIVED: 'В архиве',
} as const;

export interface SellerOfferSummary {
  readonly id: string;
  readonly title: string;
  readonly price: number;
  readonly executionDays: number;
  readonly status: keyof typeof listingStatusLabels;
  readonly publishedAt: string | null;
}

export interface SellerOffer extends SellerOfferInput, SellerOfferSummary {
  readonly sellerId: string;
  readonly currency: string;
  readonly rejectionReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type ListingAction = 'submit' | 'pause' | 'resume' | 'archive';
