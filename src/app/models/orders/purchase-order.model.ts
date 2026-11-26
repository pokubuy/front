export const orderStatusLabels = {
  created: 'Создан',
  awaitingPayment: 'Ожидает оплаты',
  paid: 'Оплачен',
  inProgress: 'В работе',
  fulfilled: 'Выполнен продавцом',
  awaitingConfirmation: 'Ожидает подтверждения',
  completed: 'Завершён',
  disputed: 'Спор',
  cancelled: 'Отменён',
  refunded: 'Возврат',
  partiallyRefunded: 'Частичный возврат',
} as const;

export interface PurchaseOrder {
  readonly id: string;
  readonly offerId: string;
  readonly offerTitle: string;
  readonly image: string;
  readonly sellerName: string;
  readonly orderedAt: string;
  readonly total: number;
  readonly status: keyof typeof orderStatusLabels;
}
