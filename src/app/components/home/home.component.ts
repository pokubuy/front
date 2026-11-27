import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { CatalogService } from '../../services/catalog.service';
import { ApiErrorService } from '../../services/api-error.service';
import { CatalogSort } from '../../models/catalog/catalog-query.model';
import { CatalogPage } from '../../models/catalog/catalog-page.model';
import { Offer } from '../../models/catalog/offer.model';
import { IconComponent } from '../icon/icon.component';
import { SiteHeaderComponent } from '../site-header/site-header.component';
import { OfferCardComponent } from '../offer-card/offer-card.component';
import { HeroComponent } from './hero/hero.component';
import { SellerBannerComponent } from './seller-banner/seller-banner.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { OfferPreviewComponent } from '../offer-preview/offer-preview.component';
import { CategoriesComponent } from './categories/categories.component';

@Component({
  selector: 'app-home',
  imports: [
    SiteHeaderComponent,
    HeroComponent,
    IconComponent,
    OfferCardComponent,
    SellerBannerComponent,
    SiteFooterComponent,
    OfferPreviewComponent,
    CategoriesComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalog = inject(CatalogService);
  private readonly errors = inject(ApiErrorService);
  private readonly preview = viewChild(OfferPreviewComponent);
  private readonly catalogSection = viewChild<ElementRef<HTMLElement>>('catalogSection');
  protected readonly categoryError = signal('');
  protected readonly reloadCategories = signal(0);
  protected readonly categories = toSignal(
    toObservable(this.reloadCategories).pipe(
      switchMap(() => {
        this.categoryError.set('');
        return this.catalog.getCategories().pipe(
          catchError(() => {
            this.categoryError.set('Не удалось загрузить категории.');
            return of([]);
          }),
        );
      }),
    ),
    { initialValue: [] },
  );
  protected readonly search = signal('');
  protected readonly categoryId = signal('');
  protected readonly sort = signal<CatalogSort>('newest');
  protected readonly favoriteIds = signal<readonly string[]>([]);
  protected readonly favoritesOnly = signal(false);
  protected readonly pageIndex = signal(0);
  protected readonly reload = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly previewError = signal('');
  protected readonly selectedOffer = signal<Offer | null>(null);
  protected readonly page = signal<CatalogPage>({ items: [], total: 0 });
  protected readonly choosingSubcategory = computed(
    () =>
      !!this.categoryId() &&
      this.categories().some((category) => category.parentId === this.categoryId()),
  );
  private readonly query = computed(() => ({
    search: this.search(),
    categoryId: this.categoryId(),
    sort: this.sort(),
    favoriteIds: this.favoritesOnly() ? this.favoriteIds() : undefined,
    page: this.pageIndex(),
    reload: this.reload(),
    choosing: this.choosingSubcategory(),
  }));
  protected readonly heading = computed(() =>
    this.favoritesOnly()
      ? 'Избранное'
      : this.search().trim()
        ? 'Результаты поиска'
        : (this.categories().find((category) => category.id === this.categoryId())?.name ??
          'Найди то самое'),
  );

  constructor() {
    toObservable(this.query)
      .pipe(
        switchMap((query) => {
          this.loading.set(true);
          this.error.set('');
          if (query.page === 0) this.page.set({ items: [], total: 0 });
          const request = query.choosing
            ? of({ items: [], total: 0 })
            : this.catalog.getOffers(query);
          return request.pipe(
            map((page) => ({ page, index: query.page })),
            catchError((error: unknown) => {
              this.error.set(this.errors.message(error, 'Не удалось загрузить предложения.'));
              return of(undefined);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (!result) return;
        this.page.update((previous) => ({
          items:
            result.index === 0
              ? result.page.items
              : [
                  ...previous.items,
                  ...result.page.items.filter(
                    (offer) => !previous.items.some((item) => item.id === offer.id),
                  ),
                ],
          total: result.page.total,
        }));
      });
    afterNextRender(() => {
      this.route.queryParamMap
        .pipe(
          switchMap((params) => {
            this.previewError.set('');
            const id = params.get('offer');
            return id
              ? this.catalog.getOffer(id).pipe(
                  map((offer) => ({ offer })),
                  catchError(() => {
                    this.previewError.set('Не удалось открыть услугу. Попробуйте ещё раз.');
                    return of(undefined);
                  }),
                )
              : of(undefined);
          }),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((result) => {
          if (result?.offer) this.openOffer(result.offer);
          else if (result) this.previewError.set('УСЛУГА НЕ НАЙДЕНА');
        });
    });
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.pageIndex.set(0);
  }
  protected showMore(): void {
    if (this.loading() || this.error()) return;
    this.loading.set(true);
    this.pageIndex.update((value) => value + 1);
  }
  protected selectCategory(value: string): void {
    this.categoryId.set(value);
    this.pageIndex.set(0);
    if (!this.choosingSubcategory()) this.scrollToCatalog();
  }
  protected scrollToCatalog(): void {
    this.catalogSection()?.nativeElement.scrollIntoView({ block: 'start' });
  }
  protected changeSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as CatalogSort);
    this.pageIndex.set(0);
  }
  protected toggleFavoritesView(): void {
    this.favoritesOnly.update((value) => !value);
    this.categoryId.set('');
    this.pageIndex.set(0);
    this.scrollToCatalog();
  }
  protected toggleFavorite(id: string): void {
    this.favoriteIds.update((ids) =>
      ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
    );
    if (this.favoritesOnly()) this.pageIndex.set(0);
  }
  protected resetCatalog(): void {
    this.search.set('');
    this.categoryId.set('');
    this.favoritesOnly.set(false);
    this.pageIndex.set(0);
  }
  protected openOffer(offer: Offer): void {
    this.selectedOffer.set(offer);
    this.preview()?.open();
  }
}
