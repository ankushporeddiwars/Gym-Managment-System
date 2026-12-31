import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { PendingFeesComponent } from './pending-fees.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';
import { PaymentService } from '../../../services/payment/payment.service';
import { MessageOffer } from '../../../services/messages/message-offer';

const members = [
  { userId: 1, firstName: 'Asha', lastName: 'Rao', remainingAmount: 0 },
  { userId: 2, firstName: 'Ravi', lastName: 'Shah', remainingAmount: 500, remaingAmtPayDate: '2999-01-01' },
  { userId: 3, firstName: 'Meera', lastName: 'Das', remainingAmount: 1500, remaingAmtPayDate: '2020-01-01' },
  { userId: 4, firstName: 'Old', lastName: 'Record' },
] as any[];

const offer = jasmine.createSpy('offer');

describe('PendingFeesComponent', () => {
  let fixture: ComponentFixture<PendingFeesComponent>;
  let component: PendingFeesComponent;
  let service: jasmine.SpyObj<PaymentService>;
  let navigate: jasmine.Spy;

  beforeEach(() => {
    service = jasmine.createSpyObj('PaymentService', ['collect']);
    service.collect.and.returnValue(of({ id: 12 } as any));
    TestBed.configureTestingModule({
      imports: [PendingFeesComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: PaymentService, useValue: service },
        { provide: MessageOffer, useValue: { show: offer } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(PendingFeesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists who owes money, the earliest due date first', () => {
    expect(component.owing().map(m => m.userId)).toEqual([3, 2]);
    expect(component.total()).toBe(2000);
    expect(component.isOverdue(members[2])).toBeTrue();
    expect(component.isOverdue(members[1])).toBeFalse();
  });

  it('collects the full amount and opens the receipt', () => {
    component.choose(members[2]);
    fixture.detectChanges();
    component.collect();
    const sent = service.collect.calls.mostRecent().args[0];
    expect(sent.UserId).toBe(3);
    expect(sent.Amount).toBe(1500);
    expect(sent.Method).toBe('Cash');
    expect(sent.RemaingAmtPayDate).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/main/printReceipt', 12]);
  });

  it('needs a date for the rest of a part payment', () => {
    component.choose(members[2]);
    component.form.patchValue({ amount: 1000 });
    expect(component.left()).toBe(500);
    component.collect();
    expect(service.collect).not.toHaveBeenCalled();
    component.form.patchValue({ payDate: new Date(2999, 0, 5) });
    component.collect();
    expect(service.collect.calls.mostRecent().args[0].RemaingAmtPayDate!.toISOString()).toBe('2999-01-05T00:00:00.000Z');
  });

  it('refuses nothing, or more than is owed', () => {
    component.choose(members[1]);
    component.form.patchValue({ amount: 501 });
    expect(component.form.hasError('tooMuch')).toBeTrue();
    component.form.patchValue({ amount: 0 });
    component.collect();
    expect(component.isWrong('amount')).toBeTrue();
    expect(service.collect).not.toHaveBeenCalled();
  });

  it('checks the amount again when another member is chosen', () => {
    component.choose(members[2]);
    component.choose(members[1]);
    expect(component.form.value.amount).toBe(500);
    expect(component.form.valid).toBeTrue();
  });

  it('stays on the page when saving fails', () => {
    service.collect.and.returnValue(throwError(() => new Error('x')));
    component.choose(members[1]);
    component.collect();
    expect(navigate).not.toHaveBeenCalled();
    expect(component.busy()).toBeFalse();
  });
});
