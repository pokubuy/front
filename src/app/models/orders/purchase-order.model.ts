export const orderStatusLabels = {
  CREATED: 'Создан',
  PENDING_PAYMENT: 'Ожидает оплаты',
  PAID: 'Оплачен',
  IN_PROGRESS: 'В работе',
  COMPLETED_BY_SELLER: 'Ожидает подтверждения',
  FINISHED: 'Завершён',
  DISPUTE: 'Спор',
  CANCELED: 'Отменён',
  REFUNDED: 'Возврат',
} as const;

export interface OrderResponse {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly status: keyof typeof orderStatusLabels;
  readonly totalAmount: number;
  readonly createdAt: string;
}

export interface PurchaseOrder extends OrderResponse {
  readonly offerTitle: string;
  readonly image: string;
  readonly sellerName: string;
  readonly offerAvailable: boolean;
}

export type OrderDirection = 'outgoing' | 'incoming';
export type OrderAction = 'pay' | 'confirm' | 'accept' | 'complete';
