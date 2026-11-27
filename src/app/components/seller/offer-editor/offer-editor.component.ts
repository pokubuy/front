import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  combineLatest,
  filter,
  finalize,
  map,
  of,
  startWith,
  switchMap,
  takeUntil,
} from 'rxjs';
import { SellerOfferInput } from '../../../models/seller/seller-offer-input.model';
import { SellerOffer } from '../../../models/seller/seller-offer.model';
import { CatalogService } from '../../../services/catalog.service';
import { SellerService } from '../../../services/seller.service';
import { AuthSessionService } from '../../../services/auth-session.service';
import { ApiErrorService } from '../../../services/api-error.service';
import { IconComponent } from '../../icon/icon.component';
import { SiteHeaderComponent } from '../../site-header/site-header.component';
import { SiteFooterComponent } from '../../site-footer/site-footer.component';

@Component({
  selector: 'app-offer-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgOptimizedImage,
    IconComponent,
    SiteHeaderComponent,
    SiteFooterComponent,
  ],
  templateUrl: './offer-editor.component.html',
  styleUrl: './offer-editor.component.scss',
})
export class OfferEditorComponent {
  private readonly seller = inject(SellerService);
  protected readonly catalog = inject(CatalogService);
  protected readonly session = inject(AuthSessionService);
  private readonly errors = inject(ApiErrorService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly accountChanges = toObservable(this.session.accountId);
  private readonly formElement = viewChild<ElementRef<HTMLFormElement>>('editorForm');
  private readonly builder = inject(NonNullableFormBuilder);
  protected readonly offerId = signal<string | null>(null);
  protected readonly offer = signal<SellerOffer | undefined>(undefined);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly notFound = signal(false);
  protected readonly pending = signal(false);
  protected readonly error = signal('');
  protected readonly allCategories = toSignal(
    this.catalog.getCategories().pipe(
      catchError(() => {
        this.loadError.set('Не удалось загрузить категории. Откройте страницу ещё раз.');
        return of([]);
      }),
    ),
    { initialValue: [] },
  );
  protected readonly categories = computed(() =>
    this.allCategories().filter((category) => !category.parentId),
  );
  protected readonly editable = computed(
    () => !this.offer() || ['DRAFT', 'REJECTED'].includes(this.offer()!.status),
  );
  protected readonly form = this.builder.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.maxLength(10000)]],
    parentId: ['', Validators.required],
    categoryId: ['', Validators.required],
    price: this.builder.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(9999999999.99),
      Validators.pattern(/^\d+(\.\d{1,2})?$/),
    ]),
    executionDays: [
      1,
      [Validators.required, Validators.min(1), Validators.max(365), Validators.pattern(/^\d+$/)],
    ],
    quantityAvailable: [
      1,
      [Validators.required, Validators.min(0), Validators.max(999999), Validators.pattern(/^\d+$/)],
    ],
  });
  private readonly parentId = toSignal(
    this.form.controls.parentId.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );
  protected readonly selectedCategoryId = toSignal(
    this.form.controls.categoryId.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );
  protected readonly subcategories = computed(() =>
    this.allCategories().filter(
      (category) => !!this.parentId() && category.parentId === this.parentId(),
    ),
  );

  constructor() {
    combineLatest([
      inject(ActivatedRoute).paramMap,
      this.accountChanges,
      toObservable(this.session.isSeller),
    ])
      .pipe(
        switchMap(([params, account, isSeller]) => {
          const id = params.get('id');
          this.offerId.set(id);
          this.offer.set(undefined);
          this.notFound.set(false);
          this.error.set('');
          this.form.reset();
          this.loading.set(!!account && isSeller);
          if (!account || !isSeller) return of(undefined);
          return combineLatest([
            id ? this.seller.getMyOffer(id) : of(undefined),
            this.catalog.getCategories(),
          ]).pipe(
            map(([offer, categories]) => ({ id, offer, categories })),
            catchError((error: unknown) => {
              this.loadError.set(
                this.errors.message(
                  error,
                  'Не удалось загрузить услугу. Откройте страницу ещё раз.',
                ),
              );
              return of(undefined);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (!result) return;
        this.offer.set(result.offer);
        this.notFound.set(!!result.id && !result.offer);
        if (result.offer) {
          const parentId =
            result.categories.find((category) => category.id === result.offer!.categoryId)
              ?.parentId ?? '';
          this.form.patchValue({ ...result.offer, parentId });
        }
      });
  }

  protected fieldError(field: keyof typeof this.form.controls): string {
    const control = this.form.controls[field];
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Заполните это поле.';
    if (control.hasError('maxlength'))
      return field === 'title' ? 'Не более 200 символов.' : 'Не более 10 000 символов.';
    if (control.hasError('min'))
      return field === 'price' ? 'Минимальная цена — 0,01 ₽.' : 'Значение меньше допустимого.';
    if (control.hasError('max')) return 'Указано слишком большое значение.';
    if (control.hasError('pattern'))
      return field === 'price' ? 'Укажите цену с точностью до копеек.' : 'Укажите целое число.';
    return '';
  }

  protected submit(): void {
    if (
      this.pending() ||
      this.loading() ||
      this.notFound() ||
      !this.editable() ||
      !this.session.isSeller()
    )
      return;
    this.form.controls.title.setValue(this.form.controls.title.value.trim());
    this.form.controls.description.setValue(this.form.controls.description.value.trim());
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.formElement()
        ?.nativeElement.querySelector<HTMLElement>('.ng-invalid:not(form)')
        ?.focus();
      return;
    }
    const { title, description, categoryId, price, executionDays, quantityAvailable } =
      this.form.getRawValue();
    if (price === null) return;
    if (!this.subcategories().some((category) => category.id === categoryId)) {
      this.error.set('Выберите подкатегорию услуги.');
      return;
    }
    const input: SellerOfferInput = {
      title,
      description,
      categoryId,
      price,
      executionDays,
      quantityAvailable,
    };
    const id = this.offerId();
    const account = this.session.accountId();
    this.pending.set(true);
    this.error.set('');
    (id ? this.seller.updateOffer(id, input) : this.seller.createOffer(input))
      .pipe(
        takeUntil(this.accountChanges.pipe(filter((current) => current !== account))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/seller');
        },
        error: (error: unknown) =>
          this.error.set(
            this.errors.message(
              error,
              'Не удалось сохранить услугу. Проверьте список услуг перед повторной отправкой.',
            ),
          ),
      });
  }
}
