import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { ClassService } from '../../../services/classes/class.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { PackageService } from '../../../services/package/package.service';
import { ClassBookingsComponent } from './class-bookings.component';

const tomorrow = toDay(addDays(new Date(), 1));
const daily = { trainer: '', room: '', days: [1, 2, 3, 4, 5, 6, 7], minutes: 60, capacity: 2 };
const classes = [
  { ...daily, classId: 1, name: 'Yoga', start: '18:00' },
  { ...daily, classId: 2, name: 'Night over', start: '00:00', minutes: 0 },
];
const booking = (bookingId: number, userId: number) => ({ bookingId, classId: 1, date: tomorrow, userId, memberName: `M${userId}` });
const members = [1, 2, 3, 4, 5].map(userId => ({
  userId, firstName: `M${userId}`, lastName: '', contactNumber: 9000000000 + userId, startDate: '2020-01-01', endDate: userId === 5 ? '2020-12-31' : '2999-12-31'
})) as any[];

describe('Class bookings', () => {
  let service: jasmine.SpyObj<ClassService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let fixture: ComponentFixture<ClassBookingsComponent>;
  let page: HTMLElement;
  let component: ClassBookingsComponent;

  beforeEach(() => {
    service = jasmine.createSpyObj('ClassService', ['getClasses', 'getBookings', 'book', 'cancelBooking']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getClasses.and.returnValue(of(classes));
    service.getBookings.and.returnValue(of([booking(3, 3), booking(1, 1), booking(2, 2)]));
    service.book.and.returnValue(of({}));
    service.cancelBooking.and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ClassService, useValue: service },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
    fixture = TestBed.createComponent(ClassBookingsComponent);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    fixture.detectChanges();
    component.chooseDay(tomorrow);
    component.chooseClass(1);
    fixture.detectChanges();
  });

  const people = () => Array.from(page.querySelectorAll('.people')).map(part => Array.from(part.querySelectorAll('li b')).map(b => b.textContent));

  it('shows who has a place and who waits', () => {
    expect(people()).toEqual([['M1', 'M2'], ['M3']]);
    expect(page.querySelector('.class[aria-pressed=true]')!.textContent).toContain('2 of 2 places taken, 1 waiting');
  });

  it('gives a free place to the first one waiting', () => {
    page.querySelector<HTMLButtonElement>('.people .btn-danger')!.click();
    fixture.detectChanges();
    expect(service.cancelBooking).toHaveBeenCalledOnceWith(1);
    expect(people()).toEqual([['M2', 'M3']]);
    expect(toastr.success.calls.mostRecent().args[0]).toContain('M3 now has the place');
  });

  it('books a member on the chosen day', () => {
    component.choose(members[3]);
    expect(service.book).toHaveBeenCalledOnceWith({ ClassId: 1, Date: tomorrow, UserId: 4 });
    expect(toastr.success.calls.mostRecent().args[0]).toContain('waiting list');
    expect(service.getBookings).toHaveBeenCalledTimes(2);
  });

  it('refuses a second booking', () => {
    component.choose(members[0]);
    fixture.detectChanges();
    expect(service.book).not.toHaveBeenCalled();
    expect(page.querySelector('.refused')!.textContent).toContain('already on the list');
    expect(page.querySelector('.refused button')).toBeNull();
  });

  it('can book a member whose membership has ended after a warning', () => {
    component.choose(members[4]);
    fixture.detectChanges();
    expect(service.book).not.toHaveBeenCalled();
    page.querySelector<HTMLButtonElement>('.refused button')!.click();
    expect(service.book).toHaveBeenCalled();
  });

  it('does not change a class that is over', () => {
    component.chooseDay(toDay(new Date()));
    component.chooseClass(2);
    fixture.detectChanges();
    expect(page.textContent).toContain('This class is over');
    expect(page.querySelector('app-member-picker')).toBeNull();
  });

  it('stays within the days that can be booked', () => {
    component.move(1);
    component.move(1);
    component.move(1);
    fixture.detectChanges();
    expect(component.days()[6]).toBe(toDay(addDays(new Date(), 27)));
    expect(page.querySelector<HTMLButtonElement>('[aria-label="Next week"]')!.disabled).toBeTrue();
  });
});
