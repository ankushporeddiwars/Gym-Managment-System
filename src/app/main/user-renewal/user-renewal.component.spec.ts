import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { UserRenewalComponent } from './user-renewal.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { PackageService } from '../../../services/package/package.service';
import { UserRenewalService } from '../../../services/Renewal/user-renewal.service';
import { IRenewal } from '../../dataModels/models/IRenewal';
import { MessageOffer } from '../../../services/messages/message-offer';

const packages = [
  { id: 1, package: 'Gym', duration: 1, months: '1 Month', fee: 1000, isActive: 1 },
  { id: 2, package: 'Cardio', duration: 12, months: '12 Months', fee: 9000, isActive: 1 },
  { id: 3, package: 'Old', duration: 1, months: '1 Month', fee: 1, isActive: 0 },
];
const members = [
  { userId: 1, firstName: 'Asha', lastName: 'Rao', packageId: 2, remainingAmount: 0, startDate: '2020-01-01', endDate: '2999-05-31T00:00:00' },
  { userId: 2, firstName: 'Ravi', lastName: 'Shah', packageId: 1, remainingAmount: 1500, startDate: '2020-01-01', endDate: '2020-12-31T00:00:00' },
  { userId: 3, firstName: 'Meera', lastName: 'Das', packageId: 3, startDate: '2020-01-01', endDate: '2021-12-31T00:00:00' },
];

const offer = jasmine.createSpy('offer');

describe('UserRenewalComponent', () => {
  let fixture: ComponentFixture<UserRenewalComponent>;
  let component: UserRenewalComponent;
  let service: jasmine.SpyObj<UserRenewalService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let navigate: jasmine.Spy;

  const open = (userId?: string) => {
    service = jasmine.createSpyObj('UserRenewalService', ['renewMembership']);
    service.renewMembership.and.returnValue(of({}));
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    TestBed.configureTestingModule({
      imports: [UserRenewalComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap(userId ? { userId } : {})) } },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of(packages) } },
        { provide: UserRenewalService, useValue: service },
        { provide: MessageOffer, useValue: { show: offer } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(UserRenewalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    fixture.detectChanges();
  };
  const sent = (): IRenewal => service.renewMembership.calls.mostRecent().args[0];

  it('lists members who need a renewal, latest first, and can search everyone', () => {
    open();
    expect(component.toRenew().map(m => m.userId)).toEqual([3, 2]);
    component.search.set('asha');
    expect(component.toRenew().map(m => m.userId)).toEqual([1]);
  });

  it('continues a running membership without a gap', () => {
    open('1');
    expect(component.form.getRawValue()).toEqual({
      packageId: 2, start: new Date(2999, 5, 1), end: new Date(3000, 4, 31), fees: 9000, paid: 9000, paymentMethod: 'Cash', payDate: null
    });
    component.renew();
    expect(JSON.parse(JSON.stringify(sent()))).toEqual({
      UserId: 1, PackageId: 2, StartDate: '2999-06-01T00:00:00.000Z', EndDate: '3000-05-31T00:00:00.000Z',
      Fees: 9000, PaidAmount: 9000, RemainingAmount: 0, RemaingAmtPayDate: null, PaymentMethod: 'Cash'
    });
    expect(navigate).toHaveBeenCalledWith(['/main/renewal']);
    expect(offer).toHaveBeenCalledWith('Renewed', jasmine.any(Function));
  });

  it('adds older pending fees and needs a date for what is left', () => {
    open('2');
    expect(component.total()).toBe(2500);
    expect(component.form.value.paid).toBe(2500);
    component.form.patchValue({ paid: 2000 });
    expect(component.pending()).toBe(500);
    component.renew();
    expect(service.renewMembership).not.toHaveBeenCalled();
    component.form.patchValue({ payDate: new Date(2999, 0, 1) });
    component.renew();
    expect(sent().RemainingAmount).toBe(500);
  });

  it('refuses overlapping dates and paying too much', () => {
    open('1');
    component.form.patchValue({ start: new Date(2999, 4, 31) });
    expect(component.form.hasError('overlap')).toBeTrue();
    component.form.patchValue({ start: new Date(2999, 5, 1), paid: 9001 });
    expect(component.form.hasError('overlap')).toBeFalse();
    expect(component.form.hasError('paidTooMuch')).toBeTrue();
  });

  it('asks for a package when the old one is no longer offered', () => {
    open('3');
    expect(component.form.value.packageId).toBeNull();
    component.renew();
    expect(service.renewMembership).not.toHaveBeenCalled();
    expect(component.isWrong('packageId')).toBeTrue();
  });

  it('stays on the form when saving fails', () => {
    open('1');
    service.renewMembership.and.returnValue(throwError(() => new Error('x')));
    component.renew();
    expect(toastr.error).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(component.busy()).toBeFalse();
  });

  it('says when the member does not exist', () => {
    open('99');
    expect(fixture.nativeElement.textContent).toContain('no member with ID 99');
  });
});
