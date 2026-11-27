import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, filter, finalize, of, switchMap, takeUntil } from 'rxjs';
import {
  listingStatusLabels,
  ListingAction,
  SellerOfferSummary,
} from '../../models/seller/seller-offer.model';
import { SellerService } from '../../services/seller.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ApiErrorService } from '../../services/api-error.service';
import { IconComponent } from '../icon/icon.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { SiteHeaderComponent } from '../site-header/site-header.component';

@Component({
  selector: 'app-seller',
  imports: [
    CurrencyPipe,
    RouterLink,
    NgOptimizedImage,
    IconComponent,
    SiteHeaderComponent,
    SiteFooterComponent,
  ],
  templateUrl: './seller.component.html',
  styleUrl: './seller.component.scss',
})
export class SellerComponent {
  protected readonly session = inject(AuthSessionService);
  private readonly seller = inject(SellerService);
  private readonly errors = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly accountChanges = toObservable(this.session.accountId);
  protected readonly reload = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly pending = signal<string | null>(null);
  protected readonly offers = signal<readonly SellerOfferSummary[]>([]);
  protected readonly statuses = listingStatusLabels;

  constructor() {
    toObservable(
      computed(() => ({
        account: this.session.accountId(),
        seller: this.session.isSeller(),
        reload: this.reload(),
      })),
    )
      .pipe(
        switchMap(({ account, seller }) => {
          this.offers.set([]);
          this.error.set('');
          this.loading.set(!!account && seller);
          return account && seller
            ? this.seller.getMyOffers().pipe(
                catchError((error: unknown) => {
                  this.error.set(this.errors.message(error, 'Не удалось загрузить услуги.'));
                  return of([]);
                }),
              )
            : of([]);
        }),
        takeUntilDestroyed(),
      )
      .subscribe((offers) => {
        this.offers.set(offers);
        this.loading.set(false);
      });
  }

  protected changeStatus(id: string, action: ListingAction): void {
    if (this.pending()) return;
    const account = this.session.accountId();
    this.pending.set(id);
    this.error.set('');
    this.seller
      .changeStatus(id, action)
      .pipe(
        takeUntil(this.accountChanges.pipe(filter((current) => current !== account))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: () => this.reload.update((value) => value + 1),
        error: (error: unknown) =>
          this.error.set(
            this.errors.message(error, 'Не удалось изменить статус услуги. Обновите список.'),
          ),
      });
  }
}
