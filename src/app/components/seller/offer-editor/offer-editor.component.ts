import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map, of, startWith, switchMap, tap } from 'rxjs';
import { SellerOfferInput } from '../../../models/seller/seller-offer-input.model';
import { CatalogService } from '../../../services/catalog.service';
import { SellerService } from '../../../services/seller.service';
import { IconComponent } from '../../icon/icon.component';
import { SiteHeaderComponent } from '../../site-header/site-header.component';
import { SiteFooterComponent } from '../../site-footer/site-footer.component';
import { OfferImagesComponent } from './offer-images/offer-images.component';

@Component({
  selector: 'app-offer-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IconComponent,
    SiteHeaderComponent,
    SiteFooterComponent,
    OfferImagesComponent,
  ],
  templateUrl: './offer-editor.component.html',
  styleUrl: './offer-editor.component.scss',
})
export class OfferEditorComponent {
  private readonly seller = inject(SellerService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formElement = viewChild<ElementRef<HTMLFormElement>>('editorForm');
  private readonly builder = inject(NonNullableFormBuilder);
  protected readonly offerId = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly pending = signal(false);
  protected readonly imagePending = signal(false);
  protected readonly error = signal('');
  protected readonly images = signal<readonly string[]>([]);
  protected readonly categories = toSignal(this.catalog.getCategories(), { initialValue: [] });
  protected readonly form = this.builder.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.maxLength(5000)]],
    categoryId: ['', Validators.required],
    subcategoryId: ['', Validators.required],
    price: this.builder.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(10000000),
      Validators.pattern(/^\d+(\.\d{1,2})?$/),
    ]),
    deliveryMinutes: [
      30,
      [Validators.required, Validators.min(1), Validators.max(525600), Validators.pattern(/^\d+$/)],
    ],
    quantity: [
      1,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(1000000),
        Validators.pattern(/^\d+$/),
      ],
    ],
  });
  protected readonly subcategories = toSignal(
    this.form.controls.categoryId.valueChanges.pipe(
      startWith(''),
      switchMap((categoryId) => this.catalog.getSubcategories(categoryId)),
    ),
    { initialValue: [] },
  );

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
        }),
        switchMap((params) => {
          const id = params.get('id');
          return (id ? this.seller.getMyOffer(id) : of(undefined)).pipe(
            map((offer) => ({ id, offer })),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: ({ id, offer }) => {
          this.offerId.set(id);
          this.notFound.set(!!id && !offer);
          this.form.reset();
          this.images.set(offer?.images ?? []);
          if (offer) this.form.patchValue(offer);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.notFound.set(true);
          this.error.set('Не удалось загрузить услугу. Попробуйте открыть её ещё раз.');
        },
      });
  }

  protected fieldError(field: keyof typeof this.form.controls): string {
    const control = this.form.controls[field];
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Заполните это поле.';
    if (control.hasError('maxlength'))
      return field === 'title' ? 'Не более 120 символов.' : 'Не более 5 000 символов.';
    if (control.hasError('min'))
      return field === 'price' ? 'Минимальная цена — 0,01 ₽.' : 'Укажите значение не меньше 1.';
    if (control.hasError('max')) return 'Указано слишком большое значение.';
    if (control.hasError('pattern'))
      return field === 'price' ? 'Укажите цену с точностью до копеек.' : 'Укажите целое число.';
    return '';
  }

  protected submit(): void {
    if (this.pending() || this.imagePending() || this.loading() || this.notFound()) return;
    this.form.controls.title.setValue(this.form.controls.title.value.trim());
    this.form.controls.description.setValue(this.form.controls.description.value.trim());
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.formElement()
        ?.nativeElement.querySelector<HTMLElement>('.ng-invalid:not(form)')
        ?.focus();
      return;
    }
    const values = this.form.getRawValue();
    if (values.price === null) return;
    const input: SellerOfferInput = { ...values, price: values.price, images: this.images() };
    const id = this.offerId();
    this.pending.set(true);
    this.error.set('');
    (id ? this.seller.updateOffer(id, input) : this.seller.createOffer(input))
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/seller');
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof Error
              ? error.message
              : 'Не удалось сохранить услугу. Попробуйте ещё раз.',
          ),
      });
  }
}
