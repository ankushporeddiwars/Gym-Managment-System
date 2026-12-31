import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { gymSettings } from '../../../../config/gym-settings';
import { SaleService } from '../../../../services/sales/sale.service';

/** The receipt of a sale, to print. It looks like a payment receipt. */
@Component({
  selector: 'app-sale-receipt',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatCardModule, RouterLink],
  templateUrl: './sale-receipt.component.html',
  styleUrl: '../../print-receipt/print-receipt.component.scss'
})
export class SaleReceiptComponent {
  private readonly service = inject(SaleService);
  readonly gym = gymSettings;

  /** undefined while loading, null when it does not exist. */
  readonly sale = toSignal(inject(ActivatedRoute).paramMap.pipe(
    switchMap(params => this.service.getSale(Number(params.get('saleId')))
      .pipe(map(sale => sale ?? null), catchError(() => of(null))))
  ));
  readonly subtotal = computed(() => this.sale()!.amount + this.sale()!.discount);

  print(): void {
    window.print();
  }
}
