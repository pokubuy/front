import { inject, Service } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, of, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ListingAction,
  SellerOffer,
  SellerOfferSummary,
} from '../models/seller/seller-offer.model';
import { SellerOfferInput } from '../models/seller/seller-offer-input.model';

@Service()
export class SellerService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiDomain}/seller/listings`;

  getMyOffers(): Observable<readonly SellerOfferSummary[]> {
    return this.http
      .get<readonly SellerOfferSummary[]>(this.url, { transferCache: false })
      .pipe(timeout(15000));
  }

  getMyOffer(id: string): Observable<SellerOffer | undefined> {
    return this.http
      .get<SellerOffer>(`${this.url}/${encodeURIComponent(id)}`, { transferCache: false })
      .pipe(
        timeout(15000),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(undefined)
            : throwError(() => error),
        ),
      );
  }

  createOffer(input: SellerOfferInput): Observable<SellerOffer> {
    return this.http.post<SellerOffer>(this.url, input).pipe(timeout(15000));
  }

  updateOffer(id: string, input: SellerOfferInput): Observable<SellerOffer> {
    return this.http
      .put<SellerOffer>(`${this.url}/${encodeURIComponent(id)}`, input)
      .pipe(timeout(15000));
  }

  changeStatus(id: string, action: ListingAction): Observable<SellerOffer | null> {
    return this.http
      .post<SellerOffer | null>(`${this.url}/${encodeURIComponent(id)}/${action}`, {})
      .pipe(timeout(15000));
  }
}
