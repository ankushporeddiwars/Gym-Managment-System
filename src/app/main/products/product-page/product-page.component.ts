import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map, Subscription } from 'rxjs';
import { dayOf } from '../../../../services/members/member-status';
import { expiryState, profitOf, stockState } from '../../../../services/products/product-figures';
import { ProductList } from '../../../../services/products/product-list';
import { ProductService } from '../../../../services/products/product.service';
import { IStockChange } from '../../../dataModels/models/IProduct';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { StockFormComponent } from '../stock-form/stock-form.component';
import { problemText } from '../../../../services/server-problem';

/** One product, its stock and everything that changed the stock. */
@Component({
  selector: 'app-product-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, StockFormComponent],
  providers: [ProductList],
  templateUrl: './product-page.component.html',
  styleUrl: './product-page.component.scss'
})
export class ProductPageComponent implements OnInit {
  readonly list = inject(ProductList);
  private readonly service = inject(ProductService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('productId')))), { initialValue: 0 });

  readonly product = computed(() => this.list.products().find(p => p.productId === this.id()));
  readonly state = computed(() => stockState(this.product()!));
  readonly expiry = computed(() => expiryState(this.product()!));
  readonly profit = computed(() => profitOf(this.product()!));

  readonly changes = signal<IStockChange[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;
  readonly busy = signal(false);

  constructor() {
    effect(onCleanup => {
      this.id();
      untracked(() => this.loadChanges());
      onCleanup(() => this.request?.unsubscribe());
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.list.load();
  }

  loadChanges(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getStockChanges(this.id()).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.changes.set(list.map(c => ({ ...c, date: dayOf(c.date) }))
        .sort((a, b) => b.changeId - a.changeId)),
      error: () => this.failed.set(true),
    });
  }

  changed(): void {
    this.list.load();
    this.loadChanges();
  }

  remove(): void {
    const product = this.product()!;
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Delete ${product.name} and its stock history? This cannot be undone. If you only stop selling it, press Edit and choose "Not sold any more" instead.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(product.productId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${product.name} was deleted`);
          this.router.navigate(['/main/products']);
        },
        error: problem => this.toastr.error(problemText(problem, `${product.name} could not be deleted`)),
      });
    });
  }
}
