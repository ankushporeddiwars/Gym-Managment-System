import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { AttendanceService } from '../../../services/attendance/attendance.service';
import { toDay } from '../../../services/members/member-status';
import { PackageService } from '../../../services/package/package.service';
import { MemberPickerComponent } from '../shared/member-picker/member-picker.component';
import { CheckInComponent } from './check-in.component';

const today = toDay(new Date());
const base = { lastName: 'Rao', city: 'Pune', startDate: '2020-01-01', endDate: '2999-12-31', remainingAmount: 0 };
const members = [
  { ...base, userId: 1, firstName: 'Asha', contactNumber: 9000000001 },
  { ...base, userId: 2, firstName: 'Ravi', contactNumber: 9000000012, endDate: '2020-12-31' },
  { ...base, userId: 12, firstName: 'Inside', contactNumber: 9000000003 },
] as any[];
const visits = [
  { visitId: 7, userId: 12, memberName: 'Inside Rao', checkIn: `${today}T00:00:01`, checkOut: null },
  { visitId: 8, userId: 1, memberName: 'Asha Rao', checkIn: `${today}T00:00:00`, checkOut: `${today}T00:00:02` },
];

describe('Member check-in', () => {
  let service: jasmine.SpyObj<AttendanceService>;
  let fixture: ComponentFixture<CheckInComponent>;
  let page: HTMLElement;

  beforeEach(() => {
    service = jasmine.createSpyObj('AttendanceService', ['getVisits', 'checkIn', 'checkOut', 'remove']);
    service.getVisits.and.returnValue(of(visits));
    service.checkIn.and.returnValue(of({}));
    service.checkOut.and.returnValue(of(null));
    service.remove.and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AttendanceService, useValue: service },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    fixture = TestBed.createComponent(CheckInComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    fixture.detectChanges();
  });

  const find = (text: string) => {
    const picker: MemberPickerComponent = fixture.debugElement.query(By.directive(MemberPickerComponent)).componentInstance;
    picker.type(text);
    picker.pick();
    fixture.detectChanges();
    return page.querySelector('.decision');
  };
  const press = (text: string) => {
    Array.from(page.querySelectorAll('button')).find(b => b.textContent!.trim() === text)!.click();
    fixture.detectChanges();
  };

  it('takes the member with exactly this ID, also when others match', () => {
    expect(find('1')!.textContent).toContain('Ready to check in');
    expect(fixture.componentInstance.member()!.userId).toBe(1);
    expect(page.textContent).toContain('Was already here today');
  });

  it('asks to choose when several members match', () => {
    expect(find('rao')).toBeNull();
    expect(page.querySelector('#hint')!.textContent).toContain('Choose the right member');
    expect(page.querySelectorAll('li').length).toBe(3);
  });

  it('checks in and is ready for the next member', () => {
    find('9000000001');
    press('Check in');
    const sent = service.checkIn.calls.mostRecent().args[0];
    expect(sent.UserId).toBe(1);
    expect(sent.CheckIn).toMatch(new RegExp(`^${today}T\\d\\d:\\d\\d:\\d\\d$`));
    expect(page.querySelector('.decision')).toBeNull();
    expect(service.getVisits).toHaveBeenCalledTimes(2);
  });

  it('keeps the member on the page when saving fails', () => {
    service.checkIn.and.returnValue(throwError(() => new Error()));
    find('1');
    press('Check in');
    expect(page.querySelector('.decision')).not.toBeNull();
    expect(fixture.componentInstance.busy()).toBeFalse();
  });

  it('warns about an ended membership and can still let the member in', () => {
    const decision = find('2')!;
    expect(decision.classList).toContain('blocked');
    expect(decision.querySelector('a')!.getAttribute('href')).toBe('/main/renewal/2');
    press('Check in anyway');
    expect(service.checkIn).toHaveBeenCalled();
  });

  it('offers to check out somebody who is inside', () => {
    expect(find('12')!.textContent).toContain('In the gym since 00:00');
    fixture.componentInstance.checkIn();
    expect(service.checkIn).not.toHaveBeenCalled();
    press('Check out');
    expect(service.checkOut.calls.mostRecent().args[0]).toBe(7);
    expect(page.querySelector('tbody')!.textContent).toContain('Nobody is in the gym now');
  });

  it('removes a check-in made by mistake', () => {
    press('Undo');
    expect(service.remove).toHaveBeenCalledWith(7);
    expect(fixture.componentInstance.visits().map(v => v.visitId)).toEqual([8]);
  });
});
