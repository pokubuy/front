import { inject, Service } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import {
  catchError,
  EMPTY,
  expand,
  forkJoin,
  map,
  Observable,
  of,
  reduce,
  shareReplay,
  switchMap,
  throwError,
  timeout,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { Category } from '../models/catalog/category.model';
import { CatalogPage } from '../models/catalog/catalog-page.model';
import { CatalogQuery } from '../models/catalog/catalog-query.model';
import { CatalogListing, Offer, SellerNameResponse } from '../models/catalog/offer.model';
import { PagedResponse } from '../models/common/paged-response.model';

@Service()
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiDomain;
  private readonly categories = this.categoryPage(0).pipe(
    expand((response) =>
      response.page.number + 1 < response.page.totalPages
        ? this.categoryPage(response.page.number + 1)
        : EMPTY,
    ),
    reduce((all, response) => [...all, ...response.content], [] as readonly Category[]),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  getCategories(): Observable<readonly Category[]> {
    return this.categories;
  }

  getOffers(query: CatalogQuery = {}): Observable<CatalogPage> {
    if (query.favoriteIds !== undefined) return this.getFavorites(query);
    const sort = {
      'price-asc': 'price,asc',
      'price-desc': 'price,desc',
      newest: 'publishedAt,desc',
    };
    let params = new HttpParams()
      .set('page', query.page ?? 0)
      .set('size', 12)
      .set('sort', sort[query.sort ?? 'newest']);
    if (query.search?.trim()) params = params.set('q', query.search.trim());
    if (query.categoryId) params = params.set('categoryId', query.categoryId);
    return this.http
      .get<PagedResponse<CatalogListing>>(`${this.baseUrl}/catalog/listings`, { params })
      .pipe(
        timeout(15000),
        switchMap((response) =>
          this.decorateOffers(response.content).pipe(
            map((items) => ({ items, total: response.page.totalElements })),
          ),
        ),
      );
  }

  getOffer(id: string): Observable<Offer | undefined> {
    return this.getListing(id).pipe(
      switchMap((listing) =>
        listing ? this.decorateOffers([listing]).pipe(map((offers) => offers[0])) : of(undefined),
      ),
    );
  }

  getListing(id: string): Observable<CatalogListing | undefined> {
    return this.http
      .get<CatalogListing>(`${this.baseUrl}/catalog/listings/${encodeURIComponent(id)}`)
      .pipe(
        timeout(15000),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(undefined)
            : throwError(() => error),
        ),
      );
  }

  getSellerName(id: string): Observable<string> {
    return this.http
      .get<SellerNameResponse>(`${this.baseUrl}/sellers/${encodeURIComponent(id)}/name`)
      .pipe(
        timeout(15000),
        map((seller) => seller.name),
        catchError(() => of('Имя продавца недоступно')),
      );
  }

  cover(categoryId?: string): string {
    if (!categoryId) return 'assets/images/catalog-services.svg';
    const covers = ['software', 'services', 'subscriptions', 'gift-cards'];
    const hash = Array.from(categoryId).reduce(
      (value, char) => (value * 31 + char.charCodeAt(0)) >>> 0,
      0,
    );
    return `assets/images/catalog-${covers[hash % covers.length]}.svg`;
  }

  private categoryPage(page: number): Observable<PagedResponse<Category>> {
    return this.http
      .get<PagedResponse<Category>>(`${this.baseUrl}/categories`, {
        params: { page, size: 100, sort: 'name,asc' },
      })
      .pipe(timeout(15000));
  }

  private decorateOffers(listings: readonly CatalogListing[]): Observable<readonly Offer[]> {
    if (!listings.length) return of([]);
    const ids = [...new Set(listings.map((listing) => listing.sellerId))];
    return forkJoin(ids.map((id) => this.getSellerName(id))).pipe(
      map((names) => {
        const sellers = new Map(ids.map((id, index) => [id, names[index]]));
        return listings.map((listing) => ({
          ...listing,
          image: this.cover(listing.categoryId),
          sellerName: sellers.get(listing.sellerId)!,
        }));
      }),
    );
  }

  private getFavorites(query: CatalogQuery): Observable<CatalogPage> {
    const ids = query.favoriteIds ?? [];
    if (!ids.length) return of({ items: [], total: 0 });
    return forkJoin(ids.map((id) => this.getOffer(id))).pipe(
      map((results) => {
        const search = query.search?.trim().toLocaleLowerCase('ru') ?? '';
        const matches = results.filter(
          (offer): offer is Offer =>
            !!offer &&
            (!query.categoryId || offer.categoryId === query.categoryId) &&
            (!search ||
              `${offer.title} ${offer.description}`.toLocaleLowerCase('ru').includes(search)),
        );
        matches.sort((a, b) => {
          if (query.sort === 'price-asc') return a.price - b.price;
          if (query.sort === 'price-desc') return b.price - a.price;
          return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
        });
        const start = (query.page ?? 0) * 12;
        return { items: matches.slice(start, start + 12), total: matches.length };
      }),
    );
  }
}
