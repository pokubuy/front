import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SellerService } from '../../services/seller.service';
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
  protected readonly offers = toSignal(inject(SellerService).getMyOffers(), {
    initialValue: [],
  });
}
