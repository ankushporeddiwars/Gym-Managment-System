import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PaymentsComponent } from './payments.component';
import { PaymentService } from '../../../services/payment/payment.service';
import { toDay } from '../../../services/members/member-status';

const payments = [
  { id: 1, receiptNo: 'R-0001', date: '2020-01-31T00:00:00', userId: 7, memberName: 'Asha Rao', purpose: 'Registration', packageName: '', amount: 1000, method: 'Cash', balance: 0 },
  { id: 2, receiptNo: 'R-0002', date: '2020-02-01', userId: 8, memberName: 'Ravi Shah', purpose: 'Renewal', packageName: '', amount: 500, method: 'UPI', balance: 0 },
  { id: 3, receiptNo: 'R-0003', date: toDay(new Date()), userId: 8, memberName: 'Ravi Shah', purpose: 'Pending Fees', packageName: '', amount: 250, method: 'Cash', balance: 0 },
];

describe('PaymentsComponent', () => {
  let fixture: ComponentFixture<PaymentsComponent>;
  let component: PaymentsComponent;
  let service: jasmine.SpyObj<PaymentService>;
  const ids = () => component.shown().map(p => p.id);

  beforeEach(() => {
    service = jasmine.createSpyObj('PaymentService', ['getPayments']);
    service.getPayments.and.returnValue(of(payments as any));
    TestBed.configureTestingModule({
      imports: [PaymentsComponent],
      providers: [provideNoopAnimations(), provideRouter([]), { provide: PaymentService, useValue: service }]
    });
    fixture = TestBed.createComponent(PaymentsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists the newest first with totals per method', () => {
    expect(ids()).toEqual([3, 2, 1]);
    expect(component.total()).toBe(1750);
    expect(component.byMethod()).toEqual([{ method: 'Cash', amount: 1250 }, { method: 'UPI', amount: 500 }]);
  });

  it('filters by text, method and days, first and last day included', () => {
    component.form.patchValue({ text: 'asha' });
    expect(ids()).toEqual([1]);
    component.form.reset();
    component.form.patchValue({ text: 'r-0002' });
    expect(ids()).toEqual([2]);
    component.form.reset();
    component.form.patchValue({ method: 'Cash', from: '2020-01-31', to: '2020-01-31' });
    expect(ids()).toEqual([1]);
    component.form.reset();
    component.showToday();
    expect(ids()).toEqual([3]);
    component.showMonth();
    expect(ids()).toEqual([3]);
  });

  it('offers another try when loading fails', () => {
    service.getPayments.and.returnValue(throwError(() => new Error('x')));
    component.list.load();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('could not be loaded');
  });
});
