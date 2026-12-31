import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { ExpenseService } from '../../../services/expenses/expense.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { IExpense } from '../../dataModels/models/IExpense';
import { ExpenseFormComponent } from './expense-form/expense-form.component';
import { ExpensesComponent } from './expenses.component';

const today = toDay(new Date());
const year = new Date().getFullYear();
const expense = (expenseId: number, date: string, category: string, amount: number, paidTo = ''): IExpense =>
  ({ expenseId, date, category, amount, paidTo, method: 'UPI', billNo: 'B1', note: '' });
const rent = expense(1, today + 'T00:00:00', 'Rent', 3000, 'Owner');
const power = expense(2, today, 'Electricity and water', 1000, 'City Power');

describe('ExpensesComponent', () => {
  let service: jasmine.SpyObj<ExpenseService>;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('ExpenseService', ['getExpenses', 'add', 'update', 'remove']);
    service.getExpenses.and.returnValue(of([power, rent]));
    [service.add, service.update, service.remove].forEach(s => s.and.returnValue(of(null)));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(), provideRouter([]),
        { provide: ExpenseService, useValue: service },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  const open = () => {
    const fixture = TestBed.createComponent(ExpensesComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };
  const rows = (page: HTMLElement) => Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent!);

  it('shows this month, by category', () => {
    const { page, fixture } = open();
    expect(service.getExpenses).toHaveBeenCalledOnceWith(`${year}-01-01`, `${year}-12-31`);
    expect(page.querySelector('dl')!.textContent).toContain('₹4,000');
    const kinds = page.querySelectorAll<HTMLButtonElement>('.kind');
    expect(kinds[0].textContent).toContain('Rent');
    expect(kinds[0].textContent).toContain('75 %');
    expect(rows(page).length).toBe(2);
    kinds[1].click();
    fixture.detectChanges();
    expect(rows(page).length).toBe(1);
    expect(rows(page)[0]).toContain('City Power');
  });

  it('leaves salaries to Payroll', () => {
    service.getExpenses.and.returnValue(of([{ ...expense(3, today, 'Salaries', 500, 'Sam'), salaryId: 7 }]));
    const { page } = open();
    expect(page.querySelectorAll('.actions button').length).toBe(0);
    expect(page.querySelector('.actions a')!.getAttribute('href')).toBe('/main/payroll/7');
  });

  it('finds an expense', () => {
    const { page, component, fixture } = open();
    component.search.set('owner');
    fixture.detectChanges();
    expect(rows(page).length).toBe(1);
    expect(component.shownTotal()).toBe(3000);
  });

  it('goes to another year, and ignores a late answer for the year before', () => {
    const late = new Subject<IExpense[]>();
    service.getExpenses.and.returnValues(late, of([]));
    const { component, page, fixture } = open();
    component.move(-1);
    late.next([rent]);
    fixture.detectChanges();
    expect(service.getExpenses.calls.mostRecent().args).toEqual([`${year - 1}-01-01`, `${year - 1}-12-31`]);
    expect(page.textContent).toContain('No expenses in this year');
  });

  it('says when loading fails', () => {
    service.getExpenses.and.returnValue(throwError(() => new Error()));
    expect(open().page.textContent).toContain('could not be loaded');
  });

  it('asks before it deletes', () => {
    const { component } = open();
    answer = false;
    component.remove(rent);
    expect(service.remove).not.toHaveBeenCalled();
    answer = true;
    component.remove(rent);
    expect(service.remove).toHaveBeenCalledOnceWith(1);
  });

  describe('form', () => {
    const openForm = (expense: IExpense | null, repeat = false) => {
      const opened = open();
      opened.component.show(expense, repeat);
      tick();
      opened.fixture.detectChanges();
      tick();
      return { ...opened, form: opened.fixture.debugElement.query(By.directive(ExpenseFormComponent)).componentInstance as ExpenseFormComponent };
    };

    it('saves a new expense and shows its month', fakeAsync(() => {
      const { form, component } = openForm(null);
      form.save();
      expect(service.add).not.toHaveBeenCalled();
      form.form.patchValue({ category: 'Repairs', amount: 250.5, paidTo: ' Fix It ', date: new Date(year - 1, 4, 9) });
      form.save();
      expect(service.add).toHaveBeenCalledOnceWith({
        ExpenseId: 0, Date: `${year - 1}-05-09`, Category: 'Repairs', Amount: 250.5, PaidTo: 'Fix It', Method: 'Cash', BillNo: '', Note: ''
      });
      expect(component.editing()).toBeNull();
      expect(component.month()).toBe(`${year - 1}-05`);
      expect(service.getExpenses.calls.mostRecent().args[0]).toBe(`${year - 1}-01-01`);
    }));

    it('refuses wrong amounts and days in the future', fakeAsync(() => {
      const { form } = openForm(power);
      for (const amount of [0, -5, 1.234, null]) {
        form.form.patchValue({ amount });
        expect(form.form.valid).withContext(String(amount)).toBeFalse();
      }
      form.form.patchValue({ amount: 5 });
      expect(form.form.valid).toBeTrue();
      form.form.patchValue({ date: addDays(new Date(), 1) });
      expect(form.form.valid).toBeFalse();
    }));

    it('changes an expense', fakeAsync(() => {
      const { form } = openForm(power);
      form.form.patchValue({ amount: 1100 });
      form.save();
      const sent = service.update.calls.mostRecent().args[0];
      expect([sent.ExpenseId, sent.Amount, sent.BillNo]).toEqual([2, 1100, 'B1']);
    }));

    it('repeats an expense as a new one of today', fakeAsync(() => {
      const { form } = openForm(expense(5, '2020-01-01', 'Rent', 3000, 'Owner'), true);
      form.save();
      const sent = service.add.calls.mostRecent().args[0];
      expect([sent.ExpenseId, sent.Date, sent.Amount, sent.PaidTo, sent.BillNo]).toEqual([0, today, 3000, 'Owner', '']);
    }));
  });
});
