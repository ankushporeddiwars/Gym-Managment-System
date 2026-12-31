import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { toDay } from '../../../services/members/member-status';
import { PtService } from '../../../services/personal-training/pt.service';
import { SalaryService } from '../../../services/staff/salary.service';
import { StaffAttendanceService } from '../../../services/staff/staff-attendance.service';
import { StaffService } from '../../../services/staff/staff.service';
import { ISalary } from '../../dataModels/models/ISalary';
import { IStaff } from '../../dataModels/models/IStaff';
import { PayrollComponent } from './payroll.component';
import { PayslipComponent } from './payslip/payslip.component';
import { SalaryFormComponent } from './salary-form/salary-form.component';

const person = (staffId: number, name: string, extra: Partial<IStaff> = {}): IStaff => ({
  staffId, name, role: 'Trainer', contactNumber: 1, email: '', address: '', emergencyContact: '', joinedOn: '2020-01-01T00:00:00', leftOn: null, salary: 20000, note: '',
  shifts: [{ days: [1, 2, 3, 4, 5, 6, 7], start: '06:00', end: '14:00' }], ...extra
});
const staff = [person(1, 'Asha'), person(2, 'Ravi'), person(3, 'Gone', { leftOn: '2021-01-01' }), person(4, 'Zoya', { salary: null })];
const paid = (salaryId: number, staffId: number, staffName: string): ISalary => ({
  salaryId, staffId, staffName, role: 'Trainer', month: '2026-11', monthly: 18000, workDays: 30, cutDays: 1, cut: 600, sessions: 2, sessionAmount: 500, bonus: 0,
  deduction: 900, amount: 17000, paidOn: '2026-12-01', method: 'UPI', note: ''
});

describe('PayrollComponent', () => {
  let service: jasmine.SpyObj<SalaryService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('SalaryService', ['getSalaries', 'getSalary', 'pay', 'remove']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getSalaries.and.returnValue(of([paid(7, 2, 'Ravi'), paid(8, 9, 'Old Name')]));
    service.getSalary.and.returnValue(of(paid(7, 2, 'Ravi')));
    service.pay.and.returnValue(of(null));
    service.remove.and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: SalaryService, useValue: service },
        { provide: StaffService, useValue: { getStaff: () => of(staff) } },
        { provide: StaffAttendanceService, useValue: { getMarks: () => of([]), getLeaves: () => of([]) } },
        { provide: PtService, useValue: { getPlans: () => of([]) } },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ salaryId: '7' })) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
  });

  const open = () => {
    const fixture = TestBed.createComponent(PayrollComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };
  const openForm = () => {
    const { fixture, component, page } = open();
    page.querySelector<HTMLElement>('[aria-label="Pay Asha"]')!.click();
    tick();
    fixture.detectChanges();
    tick();
    return { fixture, component, page, form: fixture.debugElement.query(By.directive(SalaryFormComponent)).componentInstance as SalaryFormComponent };
  };

  it('shows who is paid and who is not', () => {
    const { page, component } = open();
    const rows = Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent!);
    expect(rows.length).toBe(4);
    expect(rows[0]).toContain('₹20,000');
    expect(rows[1]).toContain('Old Name');
    expect(rows[2]).toContain('Paid 01/12/2026');
    expect(rows[3]).toContain('Enter salary');
    expect([component.toPay(), component.paid()]).toEqual([20000, 34000]);
  });

  it('pays a salary with a bonus and an advance, once', fakeAsync(() => {
    const { form, component, page } = openForm();
    expect(page.querySelector('app-salary-form h2')!.textContent).toContain('Asha');
    form.form.patchValue({ bonus: 1000.5, deduction: 500, note: ' Diwali ' });
    const slow = new Subject<any>();
    service.pay.and.returnValue(slow);
    form.save();
    form.save();
    expect(service.pay).toHaveBeenCalledTimes(1);
    const sent = service.pay.calls.mostRecent().args[0];
    expect(sent).toEqual(jasmine.objectContaining({
      StaffId: 1, StaffName: 'Asha', Month: component.key(), Monthly: 20000, CutDays: 0, Bonus: 1000.5, Deduction: 500, Amount: 20500.5,
      PaidOn: toDay(new Date()), Method: 'Bank Transfer', Note: 'Diwali'
    }));
    slow.next(null);
    slow.complete();
    expect(component.paying()).toBeNull();
    expect(service.getSalaries).toHaveBeenCalledTimes(2);
  }));

  it('does not pay when nothing is left', fakeAsync(() => {
    const { form, fixture, page } = openForm();
    form.form.patchValue({ deduction: 20000 });
    fixture.detectChanges();
    form.save();
    expect(page.textContent).toContain('Nothing is left to pay');
    form.form.patchValue({ deduction: -5 });
    form.save();
    expect(service.pay).not.toHaveBeenCalled();
    expect(toastr.error).toHaveBeenCalledTimes(2);
  }));

  it('asks before it undoes a payment', () => {
    const { page } = open();
    const button = page.querySelector<HTMLElement>('[aria-label="Undo the payment of Ravi"]')!;
    answer = false;
    button.click();
    expect(service.remove).not.toHaveBeenCalled();
    answer = true;
    button.click();
    expect(service.remove).toHaveBeenCalledOnceWith(7);
  });

  it('goes to another month, and ignores a late answer', () => {
    const late = new Subject<ISalary[]>();
    service.getSalaries.and.returnValues(late, of([]));
    const { component } = open();
    const before = component.key();
    component.move(-1);
    expect(component.key() < before).toBeTrue();
    expect(service.getSalaries.calls.mostRecent().args).toEqual([component.key()]);
    late.next([paid(1, 1, 'Asha')]);
    late.complete();
    expect(component.rows().some(r => r.paid)).toBeFalse();
  });

  it('says when loading fails', () => {
    service.getSalaries.and.returnValue(throwError(() => new Error()));
    expect(open().page.textContent).toContain('could not be loaded');
  });

  it('shows the payslip', () => {
    const fixture = TestBed.createComponent(PayslipComponent);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;
    expect(service.getSalary).toHaveBeenCalledOnceWith(7);
    expect(text).toContain('Payslip November 2026');
    expect(text).toContain('Days Not Paid (1 of 30)');
    expect(text).toContain('₹17,000.00');
    expect(text).not.toContain('Bonus');
  });

  it('says when a payslip does not exist', () => {
    service.getSalary.and.returnValue(throwError(() => new Error()));
    const fixture = TestBed.createComponent(PayslipComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('could not be found');
  });
});
