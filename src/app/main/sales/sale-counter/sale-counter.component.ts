import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toTime } from '../../../../services/attendance/attendance-figures';
import { MemberList } from '../../../../services/members/member-list';
import { matchesProduct } from '../../../../services/products/product-figures';
import { ProductList } from '../../../../services/products/product-list';
import { BasketItem, basketLines, basketTotal, setQuantity, whyNot } from '../../../../services/sales/sale-figures';
import { SaleService } from '../../../../services/sales/sale.service';
import { PaymentMethod, paymentMethods } from '../../../dataModels/models/IPayment';
import { IProduct } from '../../../dataModels/models/IProduct';
import { ISale } from '../../../dataModels/models/ISale';
import { IUsers } from '../../../dataModels/models/IUser';
import { MemberPickerComponent } from '../../shared/member-picker/member-picker.component';
import { problemText } from '../../../../services/server-problem';

const money = () => new FormControl<number | null>(null, [Validators.min(0), Validators.max(10_000_000), Validators.pattern(/^\d+(\.\d{1,2})?$/)]);

/** Choose products, by hand or with a barcode scanner, and take the money. */
@Component({
  selector: 'app-sale-counter',
  standalone: true,
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink, MemberPickerComponent],
  providers: [ProductList, MemberList],
  templateUrl: './sale-counter.component.html',
  styleUrl: './sale-counter.component.scss'
})
export class SaleCounterComponent implements OnInit {
  readonly list = inject(ProductList);
  readonly members = inject(MemberList);
  private readonly service = inject(SaleService);
  private readonly toastr = inject(ToastrService);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');

  readonly whyNot = (product: IProduct) => whyNot(product);
  readonly methods = paymentMethods;

  // The products
  readonly search = signal('');
  readonly hint = signal('');
  private readonly sold = computed(() => this.list.products().filter(p => p.active));
  readonly hits = computed(() => this.sold().filter(p => matchesProduct(p, this.search())));

  // The basket
  private readonly basket = signal<BasketItem[]>([]);
  readonly lines = computed(() => basketLines(this.basket(), this.list.products()));
  readonly pieces = computed(() => this.lines().reduce((sum, l) => sum + l.quantity, 0));
  readonly subtotal = computed(() => basketTotal(this.lines()));
  readonly tooMany = computed(() => this.lines().some(l => l.tooMany));
  readonly inBasket = (product: IProduct) => this.basket().find(b => b.productId === product.productId)?.quantity ?? 0;

  // The buyer
  readonly choosing = signal(false);
  readonly buyer = signal<IUsers | null>(null);

  readonly form = new FormGroup({
    discount: money(),
    method: new FormControl<PaymentMethod>('Cash', { nonNullable: true }),
    /** Only to work out the change. It is not saved. */
    received: money(),
  });
  readonly busy = signal(false);
  /** The sale that was just saved. */
  readonly done = signal<ISale | null>(null);

  ngOnInit(): void {
    this.list.load();
  }

  type(text: string): void {
    this.search.set(text);
    this.hint.set('');
  }

  /** Enter, which a barcode scanner also sends: takes the product with exactly this code, or the only one found. */
  pick(): void {
    const text = this.search().trim().toLowerCase();
    if (!text) {
      return;
    }
    const exact = this.sold().find(p => p.code.trim().toLowerCase() === text);
    const product = exact ?? (this.hits().length === 1 ? this.hits()[0] : null);
    if (product) {
      this.add(product);
      // Also after a product that cannot be sold, or the next scan would be added to this text.
      this.search.set('');
    } else {
      this.hint.set(this.hits().length ? 'Choose the right product below.' : 'No product matches.');
    }
  }

  add(product: IProduct): void {
    const why = whyNot(product);
    const now = this.inBasket(product);
    this.done.set(null);
    this.hint.set(why ? `${product.name}: ${why.toLowerCase()}.` : now >= product.stock ? `Only ${product.stock} of ${product.name} in stock.` : '');
    if (!why) {
      this.change(product, now + 1);
    }
  }

  change(product: IProduct, quantity: number): void {
    this.basket.update(basket => setQuantity(basket, product, quantity));
  }

  chooseBuyer(): void {
    if (!this.members.members().length) {
      this.members.load();
    }
    this.choosing.set(true);
  }

  setBuyer(member: IUsers | null): void {
    this.buyer.set(member);
    this.choosing.set(false);
  }

  /** Rounded to paise. */
  total(): number {
    return Math.round((this.subtotal() - Number(this.form.value.discount)) * 100) / 100;
  }

  /** What to give back, below 0 when it is not enough, or null when nothing was typed. */
  back(): number | null {
    const { method, received } = this.form.getRawValue();
    return method === 'Cash' && received !== null ? Math.round((received - this.total()) * 100) / 100 : null;
  }

  save(): void {
    if (this.busy() || !this.lines().length) {
      return;
    }
    const v = this.form.getRawValue();
    if (this.form.controls.discount.invalid || this.total() <= 0 || this.tooMany() || (this.back() ?? 0) < 0) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const buyer = this.buyer();
    this.busy.set(true);
    this.service.add({
      SoldAt: toTime(new Date()), UserId: buyer?.userId ?? null, MemberName: buyer ? `${buyer.firstName} ${buyer.lastName}` : '',
      Items: this.lines().map(l => ({ ProductId: l.product.productId, Name: l.product.name, Quantity: l.quantity, Price: l.product.price })),
      Discount: Number(v.discount), Amount: this.total(), Method: v.method
    }).pipe(finalize(() => {
      this.busy.set(false);
      // Also after an error, because then the stock may be another one.
      this.list.load();
    })).subscribe({
      next: sale => {
        this.done.set(sale);
        this.clear();
        this.box()?.nativeElement.focus();
      },
      error: problem => this.toastr.error(problemText(problem, 'The sale could not be saved. Check the stock and try again.')),
    });
  }

  clear(): void {
    this.basket.set([]);
    this.setBuyer(null);
    this.form.reset({ method: 'Cash' });
    this.hint.set('');
  }
}
