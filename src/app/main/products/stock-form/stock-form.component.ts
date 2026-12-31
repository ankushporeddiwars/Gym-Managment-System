import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { fromDay } from '../../../../services/members/membership-dates';
import { ProductService } from '../../../../services/products/product.service';
import { PaymentMethod, paymentMethods } from '../../../dataModels/models/IPayment';
import { IProduct, StockKind, stockKinds } from '../../../dataModels/models/IProduct';
import { dayMonthDates } from '../../shared/day-month-date-adapter';
import { problemText } from '../../../../services/server-problem';

/** Writes down that pieces arrived, are gone, or were counted. */
@Component({
  selector: 'app-stock-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDatepickerModule, MatNativeDateModule, MatFormFieldModule, MatInputModule],
  providers: [dayMonthDates],
  templateUrl: './stock-form.component.html',
  styles: `form > * + * { margin-top: 1rem; }`
})
export class StockFormComponent {
  readonly product = input.required<IProduct>();
  readonly saved = output<void>();

  private readonly service = inject(ProductService);
  private readonly toastr = inject(ToastrService);

  readonly kinds = stockKinds;
  readonly methods = paymentMethods;
  readonly today = fromDay(toDay(new Date()));
  readonly busy = signal(false);
  readonly form = new FormGroup({
    kind: new FormControl<StockKind>('Received', { nonNullable: true }),
    quantity: new FormControl<number | null>(null, [Validators.required, Validators.min(0), Validators.max(100_000), Validators.pattern(/^\d+$/)]),
    date: new FormControl<Date | null>(this.today, Validators.required),
    totalCost: new FormControl<number | null>(null, [Validators.min(0), Validators.max(10_000_000), Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
    supplier: new FormControl('', { nonNullable: true }),
    /** "" when it should not be added to the expenses. */
    method: new FormControl<PaymentMethod | ''>('Cash', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  }, {
    validators: group => {
      const { kind, quantity } = group.value;
      if (quantity === null || kind === 'Counted') {
        return null;
      }
      return quantity < 1 ? { none: true } : kind !== 'Received' && quantity > this.product().stock ? { tooMany: true } : null;
    }
  });

  isWrong(name: 'quantity' | 'date' | 'totalCost'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    const v = this.form.getRawValue();
    const received = v.kind === 'Received';
    if (!received) {
      // Hidden then, so a mistake there must not stop the person.
      this.form.controls.totalCost.reset();
    }
    this.form.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const cost = received && v.totalCost !== null ? Number(v.totalCost) : null;
    this.busy.set(true);
    this.service.changeStock({
      ProductId: this.product().productId, Date: toDay(v.date!), Kind: v.kind, Quantity: Number(v.quantity), Note: v.note.trim(),
      TotalCost: cost, Supplier: received ? v.supplier.trim() : '', ExpenseMethod: cost && v.method ? v.method : null
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success('Stock saved');
        this.form.reset({ kind: v.kind, date: this.today, method: v.method });
        this.saved.emit();
      },
      error: problem => this.toastr.error(problemText(problem, 'The stock could not be saved')),
    });
  }
}
