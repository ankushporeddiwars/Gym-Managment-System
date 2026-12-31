import { Component, computed, ElementRef, inject, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, Subscription } from 'rxjs';
import { categoryTotals, matchesExpense, monthTotals, sumOf } from '../../../services/expenses/expense-figures';
import { ExpenseService } from '../../../services/expenses/expense.service';
import { dayOf, toDay } from '../../../services/members/member-status';
import { IExpense } from '../../dataModels/models/IExpense';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { ExpenseFormComponent } from './expense-form/expense-form.component';
import { YearChartComponent } from './year-chart/year-chart.component';
import { problemText } from '../../../services/server-problem';

/** What the gym spent in a year or a month, and on what. */
@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, ExpenseFormComponent, YearChartComponent],
  templateUrl: './expenses.component.html',
  styleUrl: './expenses.component.scss'
})
export class ExpensesComponent implements OnInit, OnDestroy {
  private readonly service = inject(ExpenseService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');
  private readonly now = new Date();

  // One year
  readonly year = signal(this.now.getFullYear());
  readonly isLatest = computed(() => this.year() >= this.now.getFullYear());
  readonly expenses = signal<IExpense[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;
  readonly months = computed(() => monthTotals(this.expenses(), this.year(), this.now));
  readonly yearTotal = computed(() => sumOf(this.expenses()));
  /** Of the months in which something was spent. */
  readonly average = computed(() => Math.round(this.yearTotal() / Math.max(1, this.months().filter(m => m.amount).length)));

  /** The chosen month such as "2026-12", or null for the whole year. */
  readonly month = signal<string | null>(toDay(this.now).slice(0, 7));
  readonly ofPeriod = computed(() => this.expenses().filter(e => !this.month() || e.date.startsWith(this.month()!)));
  readonly total = computed(() => sumOf(this.ofPeriod()));
  readonly categories = computed(() => categoryTotals(this.ofPeriod()));

  // The table
  private readonly chosenCategory = signal<string | null>(null);
  /** Forgotten in a month that has nothing of this category. */
  readonly category = computed(() => this.categories().some(c => c.category === this.chosenCategory()) ? this.chosenCategory() : null);
  readonly search = signal('');
  readonly shown = computed(() => this.ofPeriod().filter(e => (!this.category() || e.category === this.category()) && matchesExpense(e, this.search())));
  readonly shownTotal = computed(() => sumOf(this.shown()));

  // The form
  readonly editing = signal<{ expense: IExpense | null; repeat: boolean } | null>(null);
  readonly names = computed(() => Array.from(new Set(this.expenses().map(e => e.paidTo).filter(Boolean))).sort());
  readonly busy = signal(false);

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  move(years: number): void {
    this.year.update(year => year + years);
    this.month.set(null);
    this.expenses.set([]);
    this.load();
  }

  load(): void {
    // A slow answer for another year must not replace this one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getExpenses(`${this.year()}-01-01`, `${this.year()}-12-31`).subscribe({
      next: list => {
        this.expenses.set(list.map(e => ({ ...e, date: dayOf(e.date) }))
          .sort((a, b) => b.date.localeCompare(a.date) || b.expenseId - a.expenseId));
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  toggle(category: string): void {
    this.chosenCategory.set(this.category() === category ? null : category);
  }

  show(expense: IExpense | null, repeat = false): void {
    // Closed first, so the form starts again with the other expense.
    this.editing.set(null);
    setTimeout(() => {
      this.editing.set({ expense, repeat });
      setTimeout(() => {
        this.formBox()?.nativeElement.scrollIntoView?.({ block: 'start' });
        this.formBox()?.nativeElement.querySelector<HTMLElement>(expense ? '#amount' : '#category')?.focus({ preventScroll: true });
      });
    });
  }

  /** Shows the month of the expense, so it is always there to see. */
  saved(day: string): void {
    this.editing.set(null);
    this.year.set(Number(day.slice(0, 4)));
    this.month.set(day.slice(0, 7));
    this.chosenCategory.set(null);
    this.search.set('');
    this.load();
  }

  remove(expense: IExpense): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Delete ${expense.category}, ₹${expense.amount.toLocaleString('en-US')} of ${expense.date.split('-').reverse().join('/')}? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(expense.expenseId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Expense deleted');
          this.editing.set(null);
          this.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The expense could not be deleted')),
      });
    });
  }
}
