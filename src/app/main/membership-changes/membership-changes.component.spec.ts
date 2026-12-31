import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { MembershipChangesComponent } from './membership-changes.component';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { MembershipService } from '../../../services/members/membership.service';
import { PackageService } from '../../../services/package/package.service';

describe('MembershipChangesComponent', () => {
  // A fixed "today", because freezes depend on it.
  const today = new Date(2026, 5, 10, 15);
  const day = (value: string) => new Date(value + 'T00:00:00.000Z');
  const members = [
    { userId: 1, firstName: 'Asha', startDate: '2026-01-01', endDate: '2026-12-31' },
    { userId: 2, firstName: 'Ravi', startDate: '2026-01-01', endDate: '2027-01-20', freezeFrom: '2026-06-01', freezeTo: '2026-06-20' },
    { userId: 3, firstName: 'Meera', startDate: '2026-01-01', endDate: '2027-01-05', freezeFrom: '2026-07-01', freezeTo: '2026-07-05' },
    { userId: 4, firstName: 'Old', startDate: '2025-01-01', endDate: '2025-12-31' },
  ];
  let fixture: ComponentFixture<MembershipChangesComponent>;
  let component: MembershipChangesComponent;
  let service: jasmine.SpyObj<MembershipService>;

  const open = (userId?: string) => {
    TestBed.configureTestingModule({
      imports: [MembershipChangesComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap(userId ? { userId } : {})) } },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MembershipService, useValue: service },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    fixture = TestBed.createComponent(MembershipChangesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    fixture.detectChanges();
  };

  beforeEach(() => {
    jasmine.clock().install().mockDate(today);
    service = jasmine.createSpyObj('MembershipService', ['freeze', 'resume', 'cancel']);
    service.freeze.and.returnValue(of({}));
    service.resume.and.returnValue(of({}));
    service.cancel.and.returnValue(of({}));
  });
  afterEach(() => jasmine.clock().uninstall());

  it('lists running and planned freezes', () => {
    open();
    expect(component.shown().map(m => m.userId)).toEqual([2, 3]);
  });

  it('moves the end date by the frozen days', () => {
    open('1');
    component.freezeForm.patchValue({ from: new Date(2026, 5, 10), to: new Date(2026, 5, 19), reason: 'Travel' });
    expect(component.days()).toBe(10);
    component.saveFreeze();
    expect(service.freeze).toHaveBeenCalledOnceWith({
      UserId: 1, From: day('2026-06-10'), To: day('2026-06-19'), Reason: 'Travel', EndDate: day('2027-01-10')
    });
  });

  it('refuses a freeze in the past, after the end, or backwards', () => {
    open('1');
    const tryFreeze = (from: Date, to: Date) => {
      component.freezeForm.setValue({ from, to, reason: '' });
      fixture.detectChanges();
      component.saveFreeze();
    };
    tryFreeze(new Date(2026, 5, 9), new Date(2026, 5, 19));
    tryFreeze(new Date(2027, 0, 1), new Date(2027, 0, 5));
    tryFreeze(new Date(2026, 5, 20), new Date(2026, 5, 19));
    expect(service.freeze).not.toHaveBeenCalled();
  });

  it('gives back the unused days when resuming early', () => {
    open('2');
    component.resume();
    // 10 to 20 June were not used: 11 days.
    expect(service.resume).toHaveBeenCalledOnceWith({ UserId: 2, On: day('2026-06-10'), EndDate: day('2027-01-09') });
  });

  it('removes a planned freeze completely', () => {
    open('3');
    expect(component.freeze()!.planned).toBeTrue();
    component.resume();
    expect(service.resume).toHaveBeenCalledOnceWith({ UserId: 3, On: day('2026-06-10'), EndDate: day('2026-12-31') });
  });

  it('cancels only with a reason and after confirmation', () => {
    open('1');
    const dialog = spyOn(fixture.debugElement.injector.get(MatDialog), 'open');
    component.cancel();
    expect(dialog).not.toHaveBeenCalled();
    component.cancelForm.setValue({ reason: 'Health', note: ' knee ' });
    dialog.and.returnValue({ componentInstance: {}, afterClosed: () => of(false) } as any);
    component.cancel();
    expect(service.cancel).not.toHaveBeenCalled();
    dialog.and.returnValue({ componentInstance: {}, afterClosed: () => of(true) } as any);
    component.cancel();
    expect(service.cancel).toHaveBeenCalledOnceWith({ UserId: 1, On: day('2026-06-10'), Reason: 'Health: knee' });
  });

  it('offers only a renewal when the membership has ended', () => {
    open('4');
    expect(fixture.nativeElement.textContent).toContain('This membership has ended.');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});
