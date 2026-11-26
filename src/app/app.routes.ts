import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'orders',
    title: 'Мои заказы — Pokubuy',
    loadComponent: () =>
      import('./components/order-history/order-history.component').then(
        (m) => m.OrderHistoryComponent,
      ),
  },
  {
    path: 'seller/new',
    title: 'Добавить услугу — Pokubuy',
    loadComponent: () =>
      import('./components/seller/offer-editor/offer-editor.component').then(
        (m) => m.OfferEditorComponent,
      ),
  },
  {
    path: 'seller/:id/edit',
    title: 'Изменить услугу — Pokubuy',
    loadComponent: () =>
      import('./components/seller/offer-editor/offer-editor.component').then(
        (m) => m.OfferEditorComponent,
      ),
  },
  {
    path: 'seller',
    title: 'Мои услуги — Pokubuy',
    loadComponent: () =>
      import('./components/seller/seller.component').then((m) => m.SellerComponent),
  },
  {
    path: 'auth',
    pathMatch: 'full',
    redirectTo: 'auth/login',
  },
  {
    path: 'auth/login',
    title: 'Вход — Pokubuy',
    data: { registration: false },
    loadComponent: () => import('./components/auth/auth.component').then((m) => m.AuthComponent),
  },
  {
    path: 'auth/register',
    title: 'Регистрация — Pokubuy',
    data: { registration: true },
    loadComponent: () => import('./components/auth/auth.component').then((m) => m.AuthComponent),
  },
  {
    path: '',
    pathMatch: 'full',
    title: 'Pokubuy — цифровое для твоей жизни',
    loadComponent: () => import('./components/home/home.component').then((m) => m.HomeComponent),
  },
];
