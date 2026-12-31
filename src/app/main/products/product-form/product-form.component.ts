import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { ProductList } from '../../../../services/products/product-list';
import { ProductService } from '../../../../services/products/product.service';
import { ISaveProduct, productCategories } from '../../../dataModels/models/IProduct';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

const twoDecimals = Validators.pattern(/^\d+(\.\d{1,2})?$/);
const pieces = (value: number | null) => new FormControl(value, [Validators.required, Validators.min(0), Validators.max(100_000), Validators.pattern(/^\d+$/)]);

/** Adds a product (products/new) or changes one (products/5/edit). */
@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [ProductList, dayMonthDates],
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent implements OnInit {
  readonly list = inject(ProductList);
  private readonly service = inject(ProductService);
  private readonly toastr = inject(ToastrService);
  private readonly router = inject(Router);

  /** The product being changed, or 0. */
  readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('productId')))), { initialValue: 0 });
  private readonly product = computed(() => this.list.products().find(p => p.productId === this.id()));
  readonly missing = computed(() => !!this.id() && !this.product());

  readonly categories = productCategories;
  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), c => this.isKnown('name', c)] }),
    category: new FormControl('', { nonNullable: true, validators: Validators.required }),
    code: new FormControl('', { nonNullable: true, validators: c => this.isKnown('code', c) }),
    price: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(1_000_000), twoDecimals]),
    cost: new FormControl<number | null>(null, [Validators.min(0), Validators.max(1_000_000), twoDecimals]),
    openingStock: pieces(0),
    lowStock: pieces(5),
    expiresOn: new FormControl<Date | null>(null),
    active: new FormControl(true, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const product = this.product();
      if (product) {
        untracked(() => this.form.patchValue({ ...product, expiresOn: product.expiresOn ? fromDay(product.expiresOn) : null }));
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  isWrong(name: keyof ProductFormComponent['form']['controls']): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.busy() || this.missing()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const v = this.form.getRawValue();
    const product: ISaveProduct = {
      ProductId: this.id(), Name: v.name.trim(), Category: v.category, Code: v.code.trim(), Price: Number(v.price), Cost: v.cost === null ? null : Number(v.cost),
      LowStock: Number(v.lowStock), ExpiresOn: v.expiresOn && toDay(v.expiresOn), Active: v.active, OpeningStock: this.id() ? 0 : Number(v.openingStock)
    };
    this.busy.set(true);
    (this.id() ? this.service.update(product) : this.service.add(product)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: answer => {
        this.toastr.success(`${product.Name} was saved`);
        const id = this.id() || answer?.productId;
        this.router.navigate(id ? ['/main/products', id] : ['/main/products']);
      },
      error: problem => this.toastr.error(problemText(problem, `${product.Name} could not be saved`)),
    });
  }

  /** Two products with one name or code would be mixed up at the counter. */
  private isKnown(field: 'name' | 'code', control: AbstractControl) {
    const text = (control.value ?? '').trim().toLowerCase();
    const other = text && this.list?.products().find(p => p.productId !== this.id?.() && p[field].trim().toLowerCase() === text);
    return other ? { known: other.name } : null;
  }
}
