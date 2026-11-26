import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../icon/icon.component';
@Component({
  selector: 'app-seller-banner',
  imports: [IconComponent, RouterLink],
  templateUrl: './seller-banner.component.html',
  styleUrl: './seller-banner.component.scss',
})
export class SellerBannerComponent {}
