import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map, Observable, of, switchMap, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  OrderAction,
  OrderDirection,
  OrderResponse,
  PurchaseOrder,
} from '../models/orders/purchase-order.model';
import { PagedResponse } from '../models/common/paged-response.model';
import { CatalogService } from './catalog.service';

@Service()
export class OrderHistoryService {
  private readonly http = inject(HttpClient);
  private readonly catalog = inject(CatalogService);
  private readonly url = `${environment.apiDomain}/orders`;

  getMyOrders(direction: OrderDirection, page: number): Observable<PagedResponse<PurchaseOrder>> {
    return this.http
      .get<PagedResponse<OrderResponse>>(`${this.url}/${direction}`, {
        params: { page, size: 20, sort: 'createdAt,desc' },
        transferCache: false,
      })
      .pipe(
        timeout(15000),
        switchMap((response) => {
          if (!response.content.length) return of({ ...response, content: [] });
          const listingIds = [...new Set(response.content.map((order) => order.listingId))];
          const sellerIds = [...new Set(response.content.map((order) => order.sellerId))];
          return forkJoin({
            offers: forkJoin(listingIds.map((id) => this.catalog.getListing(id))),
            names: forkJoin(sellerIds.map((id) => this.catalog.getSellerName(id))),
          }).pipe(
            map(({ offers, names }) => {
              const listings = new Map(listingIds.map((id, index) => [id, offers[index]]));
              const sellers = new Map(sellerIds.map((id, index) => [id, names[index]]));
              return {
                ...response,
                content: response.content.map((order) => {
                  const offer = listings.get(order.listingId);
                  return {
                    ...order,
                    offerTitle: offer?.title ?? 'УСЛУГА НЕ НАЙДЕНА',
                    image: this.catalog.cover(offer?.categoryId),
                    sellerName: sellers.get(order.sellerId)!,
                    offerAvailable: !!offer,
                  };
                }),
              };
            }),
          );
        }),
      );
  }

  createOrder(listingId: string): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(this.url, { listingId }).pipe(timeout(15000));
  }

  changeStatus(id: string, action: OrderAction): Observable<OrderResponse> {
    return this.http
      .post<OrderResponse>(`${this.url}/${encodeURIComponent(id)}/${action}`, {})
      .pipe(timeout(15000));
  }
}
