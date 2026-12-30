import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { catchError, map, of, switchMap } from 'rxjs';
import { gymSettings } from '../../../config/gym-settings';
import { dayOf } from '../../../services/members/member-status';
import { matchesPayment, PaymentList } from '../../../services/payment/payment-list';
import { PaymentService } from '../../../services/payment/payment.service';
import { IPayment } from '../../dataModels/models/IPayment';
import { PaymentTableComponent } from '../shared/payment-table/payment-table.component';

/**
 * main/printReceipt lists the payments, main/printReceipt/5 shows the receipt of payment 5.
 * What is hidden on paper is in styles.scss, under "@media print".
 */
@Component({
  selector: 'app-print-receipt',
  standalone: true,
  imports: [MatCardModule, PaymentTableComponent, RouterLink, CurrencyPipe, DatePipe],
  providers: [PaymentList],
  templateUrl: './print-receipt.component.html',
  styleUrl: './print-receipt.component.scss'
})
export class PrintReceiptComponent {
  readonly list = inject(PaymentList);
  readonly gym = gymSettings;
  readonly dayOf = dayOf;

  readonly paymentId = signal<string | null>(null);
  /** undefined while loading, null when there is no such receipt. */
  readonly payment = signal<IPayment | null | undefined>(undefined);

  readonly search = signal('');
  readonly shown = computed(() => this.search().trim()
    ? this.list.payments().filter(p => matchesPayment(p, this.search()))
    : this.list.payments());

  constructor() {
    const service = inject(PaymentService);
    inject(ActivatedRoute).paramMap.pipe(
      map(params => params.get('paymentId')),
      switchMap(id => {
        this.paymentId.set(id);
        this.payment.set(undefined);
        if (id === null) {
          this.list.load();
          return of(undefined);
        }
        return service.getPayment(Number(id)).pipe(catchError(() => of(null)));
      }),
      takeUntilDestroyed(),
    ).subscribe(payment => this.payment.set(payment));
  }

  print(): void {
    window.print();
  }
}
