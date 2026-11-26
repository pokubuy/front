import { inject, Service } from '@angular/core';
import { BehaviorSubject, defer, forkJoin, map, Observable, switchMap, take } from 'rxjs';
import { SellerOffer } from '../models/seller/seller-offer.model';
import { SellerOfferInput } from '../models/seller/seller-offer-input.model';
import { CatalogService } from './catalog.service';

@Service()
export class SellerService {
  private readonly catalog = inject(CatalogService);
  private readonly offers = new BehaviorSubject<readonly SellerOffer[]>([]);
  private nextId = 1;

  constructor() {
    // Seed the request-scoped/in-browser mock from the existing deterministic generator.
    // No browser storage or module-level mutable state: SSR users never share mutations.
    this.catalog
      .getOffers({ sort: 'newest', limit: 8 })
      .pipe(
        switchMap(({ items }) =>
          forkJoin(
            items.map((offer, index) =>
              this.catalog.getSubcategories(offer.categoryId).pipe(
                map((subcategories) => ({
                  id: offer.id,
                  title: offer.title,
                  description: offer.description,
                  categoryId: offer.categoryId,
                  subcategoryId: subcategories.find((item) => item.name === offer.platform)!.id,
                  platform: offer.platform,
                  image: offer.image,
                  images: [offer.image],
                  price: offer.price,
                  deliveryMinutes: offer.deliveryMinutes,
                  quantity: (index + 1) * 7,
                })),
              ),
            ),
          ),
        ),
      )
      .subscribe((offers) => this.offers.next(offers));
  }

  getMyOffers(): Observable<readonly SellerOffer[]> {
    return this.offers.asObservable();
  }

  getMyOffer(id: string): Observable<SellerOffer | undefined> {
    return this.offers.pipe(
      map((offers) => offers.find((offer) => offer.id === id)),
      take(1),
    );
  }

  createOffer(input: SellerOfferInput): Observable<SellerOffer> {
    return defer(() =>
      this.prepareOffer(`seller-offer-${this.nextId++}`, input).pipe(
        map((offer) => {
          this.offers.next([offer, ...this.offers.value]);
          return offer;
        }),
      ),
    );
  }

  updateOffer(id: string, input: SellerOfferInput): Observable<SellerOffer> {
    return defer(() => {
      if (!this.offers.value.some((offer) => offer.id === id)) {
        throw new Error('Услуга не найдена. Вернитесь к списку услуг.');
      }
      return this.prepareOffer(id, input).pipe(
        map((updated) => {
          this.offers.next(this.offers.value.map((offer) => (offer.id === id ? updated : offer)));
          return updated;
        }),
      );
    });
  }

  private prepareOffer(id: string, input: SellerOfferInput): Observable<SellerOffer> {
    return this.catalog.getSubcategories(input.categoryId).pipe(
      map((subcategories) => {
        const subcategory = subcategories.find((item) => item.id === input.subcategoryId);
        if (!subcategory) throw new Error('Выберите категорию и подкатегорию услуги.');
        return {
          ...input,
          id,
          title: input.title.trim(),
          description: input.description.trim(),
          images: [...input.images],
          image: input.images[0] ?? `assets/images/catalog-${input.categoryId}.svg`,
          platform: subcategory.name,
        };
      }),
    );
  }
}
