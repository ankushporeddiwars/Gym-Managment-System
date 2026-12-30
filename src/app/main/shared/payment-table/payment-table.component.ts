import { AfterViewInit, Component, effect, input, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { IPayment } from '../../../dataModels/models/IPayment';
import { dayOf } from '../../../../services/members/member-status';

/** The table of payments used by Payments and Print Receipt. */
@Component({
  selector: 'app-payment-table',
  standalone: true,
  imports: [MatTableModule, MatPaginatorModule, MatSortModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './payment-table.component.html',
  styleUrl: './payment-table.component.scss'
})
export class PaymentTableComponent implements AfterViewInit {
  readonly payments = input.required<IPayment[]>();
  readonly emptyText = input('No payments found.');

  readonly columns = ['receiptNo', 'date', 'memberName', 'purpose', 'packageName', 'method', 'amount', 'balance', 'actions'];
  readonly dataSource = new MatTableDataSource<IPayment>();
  readonly dayOf = dayOf;

  private readonly paginator = viewChild.required(MatPaginator);
  private readonly sort = viewChild.required(MatSort);

  constructor() {
    effect(() => this.dataSource.data = this.payments());
    this.dataSource.sortingDataAccessor = (payment, column) => {
      const value = payment[column as keyof IPayment] ?? '';
      return typeof value === 'string' ? value.toLowerCase() : value;
    };
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator();
    this.dataSource.sort = this.sort();
  }
}
