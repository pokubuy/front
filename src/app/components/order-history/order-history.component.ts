import { CurrencyPipe, DatePipe, NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { orderStatusLabels } from '../../models/orders/purchase-order.model';
import { AuthSessionService } from '../../services/auth-session.service';
import { OrderHistoryService } from '../../services/order-history.service';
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
  protected readonly orders = toSignal(inject(OrderHistoryService).getMyOrders());
  protected readonly statusLabels = orderStatusLabels;
}
