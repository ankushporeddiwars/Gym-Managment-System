import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { IPayment } from '../../app/dataModels/models/IPayment';
import { PaymentService } from './payment.service';

/** Loads the payments for a page, newest first. Add it to the page's `providers`. */
@Injectable()
export class PaymentList {
  private readonly service = inject(PaymentService);

  readonly payments = signal<IPayment[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getPayments().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.payments.set([...list].sort((a, b) =>
        b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)) || b.id - a.id)),
      error: () => this.failed.set(true),
    });
  }
}

/** True when every word of the text is in the receipt number, member name or member ID. */
export function matchesPayment(payment: IPayment, text: string): boolean {
  const all = `${payment.receiptNo} ${payment.memberName} ${payment.userId}`.toLowerCase();
  return text.toLowerCase().trim().split(/\s+/).every(word => all.includes(word));
}
