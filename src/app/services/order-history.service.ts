import { inject, Service } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { map, Observable, of, switchMap } from 'rxjs';
import { orderStatusLabels, PurchaseOrder } from '../models/orders/purchase-order.model';
import { AuthSessionService } from './auth-session.service';
import { CatalogService } from './catalog.service';

@Service()
export class OrderHistoryService {
  private readonly buyerId = toObservable(inject(AuthSessionService).accountId);
  private readonly catalog = inject(CatalogService);

  getMyOrders(): Observable<readonly PurchaseOrder[]> {
    return this.buyerId.pipe(
      switchMap((buyerId) => {
        if (!buyerId) return of([]);
        // A stable seed gives each mock buyer the same purchases on repeat visits.
        const seed = Array.from(buyerId).reduce(
          (hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0,
          0,
        );
        const statuses = Object.keys(orderStatusLabels) as PurchaseOrder['status'][];
        return this.catalog.getOffers({ limit: 96 }).pipe(
          map(({ items }) => {
            return Array.from({ length: Math.min(8, items.length) }, (_, index) => {
              const offer = items[(seed + index * 7) % items.length];
              const orderedAt = offer.publishedAt + (1 + ((seed + index * 17) % 220)) * 86_400_000;
              return {
                id: `${seed}-${index + 1}`,
                offerId: offer.id,
                offerTitle: offer.title,
                image: offer.image,
                sellerName: offer.seller.name,
                orderedAt: new Date(orderedAt).toISOString(),
                total: offer.price * (1 + ((seed + index) % 3)),
                status: statuses[(seed + index) % statuses.length],
              };
            }).sort((a, b) => b.orderedAt.localeCompare(a.orderedAt));
          }),
        );
      }),
    );
  }
}
