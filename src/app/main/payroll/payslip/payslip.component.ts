import { Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { gymSettings } from '../../../../config/gym-settings';
import { SalaryService } from '../../../../services/staff/salary.service';

/** A paid salary to print. It looks like a payment receipt. */
@Component({
  selector: 'app-payslip',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatCardModule, RouterLink],
  templateUrl: './payslip.component.html',
  styleUrl: '../../print-receipt/print-receipt.component.scss'
})
export class PayslipComponent {
  private readonly service = inject(SalaryService);
  readonly gym = gymSettings;

  /** undefined while loading, null when it does not exist. */
  readonly salary = toSignal(inject(ActivatedRoute).paramMap.pipe(
    switchMap(params => this.service.getSalary(Number(params.get('salaryId')))
      .pipe(map(salary => salary ?? null), catchError(() => of(null))))
  ));

  print(): void {
    window.print();
  }
}
