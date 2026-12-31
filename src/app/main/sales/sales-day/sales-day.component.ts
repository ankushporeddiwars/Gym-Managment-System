import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, Subscription } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { addDays, fromDay } from '../../../../services/members/membership-dates';
import { piecesSold, salesTotals } from '../../../../services/sales/sale-figures';
import { SaleService } from '../../../../services/sales/sale.service';
import { ISale } from '../../../dataModels/models/ISale';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../../services/server-problem';

/** Everything that was sold on one day, and how it was paid. */
@Component({
  selector: 'app-sales-day',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './sales-day.component.html',
  styleUrl: './sales-day.component.scss'
})
export class SalesDayComponent implements OnInit, OnDestroy {
  private readonly service = inject(SaleService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly today = toDay(new Date());
  readonly day = signal(this.today);
  readonly sales = signal<ISale[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);
  private request?: Subscription;

  readonly totals = computed(() => salesTotals(this.sales()));
  readonly pieces = computed(() => piecesSold(this.sales()));
  readonly itemsOf = (sale: ISale) => sale.items.map(i => `${i.quantity} × ${i.name}`).join(', ');

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  move(days: number): void {
    this.go(toDay(addDays(fromDay(this.day()), days)));
  }

  go(day: string): void {
    if (!day || day > this.today || day === this.day()) {
      return;
    }
    this.day.set(day);
    this.sales.set([]);
    this.load();
  }

  load(): void {
    // A slow answer for another day must not replace this one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getSales(this.day(), this.day()).subscribe({
      next: sales => {
        this.sales.set([...sales].sort((a, b) => b.soldAt.localeCompare(a.soldAt) || b.saleId - a.saleId));
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  cancel(sale: ISale): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Cancel sale ${sale.receiptNo}? Give back ₹${sale.amount.toLocaleString('en-US')}. The products go back into the stock. This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.cancel(sale.saleId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`Sale ${sale.receiptNo} cancelled`);
          this.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The sale could not be cancelled')),
      });
    });
  }
}
