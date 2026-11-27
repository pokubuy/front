import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { filter, finalize, takeUntil } from 'rxjs';
import { OrderHistoryService } from '../../services/order-history.service';
import { AuthSessionService } from '../../services/auth-session.service';
import { ApiErrorService } from '../../services/api-error.service';
import { Offer } from '../../models/catalog/offer.model';
import { IconComponent } from '../icon/icon.component';
@Component({
  selector: 'app-offer-preview',
  imports: [IconComponent, CurrencyPipe],
  templateUrl: './offer-preview.component.html',
  styleUrl: './offer-preview.component.scss',
})
export class OfferPreviewComponent {
  protected readonly session = inject(AuthSessionService);
  private readonly orders = inject(OrderHistoryService);
  private readonly errors = inject(ApiErrorService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly accountChanges = toObservable(this.session.accountId);
  protected readonly pending = signal(false);
  protected readonly error = signal('');
  readonly offer = input<Offer | null>(null);
  readonly favorite = input(false);
  readonly favoriteToggle = output<string>();
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('offerDialog');
  open(): void {
    this.error.set('');
    this.dialog()?.nativeElement.showModal();
  }
  protected close(): void {
    this.dialog()?.nativeElement.close();
  }

  protected createOrder(): void {
    const offer = this.offer();
    if (!offer || this.pending()) return;
    if (!this.session.authenticated()) {
      this.close();
      void this.router.navigate(['/auth/login'], {
        queryParams: { returnTo: '/?offer=' + encodeURIComponent(offer.id) },
      });
      return;
    }
    if (offer.sellerId === this.session.accountId() || offer.quantityAvailable <= 0) return;
    const account = this.session.accountId();
    this.pending.set(true);
    this.error.set('');
    this.orders
      .createOrder(offer.id)
      .pipe(
        takeUntil(this.accountChanges.pipe(filter((current) => current !== account))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          this.close();
          void this.router.navigateByUrl('/orders');
        },
        error: (error: unknown) =>
          this.error.set(
            this.errors.message(
              error,
              'Не удалось получить подтверждение создания. Проверьте «Мои заказы» перед повторной отправкой.',
            ),
          ),
      });
  }
}
