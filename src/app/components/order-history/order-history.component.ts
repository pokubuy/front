import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, filter, finalize, of, switchMap, takeUntil } from 'rxjs';
import {
  OrderAction,
  OrderDirection,
  orderStatusLabels,
  PurchaseOrder,
} from '../../models/orders/purchase-order.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { OrderHistoryService } from '../../services/order-history.service';
import { ApiErrorService } from '../../services/api-error.service';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { SiteHeaderComponent } from '../site-header/site-header.component';

@Component({
  selector: 'app-order-history',
  imports: [
    CurrencyPipe,
    DatePipe,
    NgOptimizedImage,
    RouterLink,
    SiteFooterComponent,
    SiteHeaderComponent,
  ],
  templateUrl: './order-history.component.html',
  styleUrl: './order-history.component.scss',
})
export class OrderHistoryComponent {
  protected readonly session = inject(AuthSessionService);
  private readonly history = inject(OrderHistoryService);
  private readonly errors = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly accountChanges = toObservable(this.session.accountId);
  protected readonly direction = signal<OrderDirection>('outgoing');
  protected readonly page = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly reload = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly pending = signal<string | null>(null);
  protected readonly orders = signal<readonly PurchaseOrder[]>([]);
  protected readonly statusLabels = orderStatusLabels;

  constructor() {
    toObservable(
      computed(() => ({
        account: this.session.accountId(),
        isSeller: this.session.isSeller(),
        direction: this.direction(),
        page: this.page(),
        reload: this.reload(),
      })),
    )
      .pipe(
        switchMap(({ account, isSeller, direction, page }) => {
          this.orders.set([]);
          this.totalPages.set(0);
          this.error.set('');
          this.loading.set(!!account);
          if (!account || (direction === 'incoming' && !isSeller)) return of(undefined);
          return this.history.getMyOrders(direction, page).pipe(
            catchError((error: unknown) => {
              this.error.set(this.errors.message(error, 'Не удалось загрузить заказы.'));
              return of(undefined);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((response) => {
        this.loading.set(false);
        if (!response) return;
        this.orders.set(response.content);
        this.totalPages.set(response.page.totalPages);
      });
  }

  protected selectDirection(direction: OrderDirection): void {
    this.direction.set(direction);
    this.page.set(0);
  }

  protected changeStatus(order: PurchaseOrder, action: OrderAction): void {
    if (this.pending() || !this.session.authenticated()) return;
    const account = this.session.accountId();
    this.pending.set(order.id);
    this.error.set('');
    this.history
      .changeStatus(order.id, action)
      .pipe(
        takeUntil(this.accountChanges.pipe(filter((current) => current !== account))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: (updated) =>
          this.orders.update((orders) =>
            orders.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
          ),
        error: (error: unknown) =>
          this.error.set(
            this.errors.message(
              error,
              'Не удалось выполнить действие. Обновите список перед повторной попыткой.',
            ),
          ),
      });
  }
}
