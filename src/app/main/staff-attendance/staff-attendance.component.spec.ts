import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, Subject, throwError } from 'rxjs';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { StaffAttendanceService } from '../../../services/staff/staff-attendance.service';
import { StaffService } from '../../../services/staff/staff.service';
import { IStaff } from '../../dataModels/models/IStaff';
import { IStaffLeave } from '../../dataModels/models/IStaffAttendance';
import { StaffAttendanceComponent } from './staff-attendance.component';
import { StaffDayComponent } from './staff-day/staff-day.component';
import { StaffLeaveComponent } from './staff-leave/staff-leave.component';
import { StaffMonthComponent } from './staff-month/staff-month.component';

const today = toDay(new Date());
const yesterday = toDay(addDays(new Date(), -1));
const person = (staffId: number, name: string, extra: Partial<IStaff> = {}): IStaff => ({
  staffId, name, role: 'Trainer', contactNumber: 1, email: '', address: '', emergencyContact: '', joinedOn: '2020-01-01', leftOn: null, salary: null, note: '',
  shifts: [{ days: [1, 2, 3, 4, 5, 6, 7], start: '06:00', end: '14:00' }], ...extra
});
const staff = [person(1, 'Asha'), person(2, 'Ravi'), person(3, 'Gone', { leftOn: '2021-01-01' })];
const leave = (leaveId: number, staffId: number, status: IStaffLeave['status']): IStaffLeave =>
  ({ leaveId, staffId, kind: 'Sick leave', from: today, to: today, reason: '', status });

describe('StaffAttendanceComponent', () => {
  let service: jasmine.SpyObj<StaffAttendanceService>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('StaffAttendanceService', ['getMarks', 'saveMark', 'removeMark', 'getLeaves', 'addLeave', 'updateLeave', 'removeLeave']);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error']);
    service.getMarks.and.returnValue(of([]));
    service.getLeaves.and.returnValue(of([leave(1, 1, 'Requested')]));
    [service.saveMark, service.removeMark, service.addLeave, service.updateLeave, service.removeLeave].forEach(s => s.and.returnValue(of(null)));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: StaffAttendanceService, useValue: service },
        { provide: StaffService, useValue: { getStaff: () => of(staff) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: toastr },
      ]
    });
  });

  const open = <T>(part: 'Day' | 'Month' | 'Leave', type: new (...args: any[]) => T) => {
    const fixture = TestBed.createComponent(StaffAttendanceComponent);
    fixture.componentInstance.part.set(part);
    fixture.detectChanges();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const press = (selector: string) => {
      page.querySelector<HTMLElement>(selector)!.click();
      fixture.detectChanges();
    };
    return { fixture, page, press, component: fixture.debugElement.query(By.directive(type)).componentInstance as T };
  };

  it('says when loading fails', () => {
    service.getLeaves.and.returnValue(throwError(() => new Error()));
    const fixture = TestBed.createComponent(StaffAttendanceComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('could not be loaded');
  });

  describe('day', () => {
    it('marks a person, and takes the mark away again', () => {
      const { page, press } = open('Day', StaffDayComponent);
      expect(page.querySelectorAll('tbody tr').length).toBe(2);
      expect(page.textContent).toContain('0 came, 0 absent, 0 on leave, 2 not marked');
      press('[data-status="Absent"]');
      expect(service.saveMark).toHaveBeenCalledOnceWith({ StaffId: 1, Date: today, Status: 'Absent', CheckIn: null, CheckOut: null });
      expect(page.textContent).toContain('1 absent');
      press('[data-status="Absent"]');
      expect(service.removeMark).toHaveBeenCalledOnceWith(1, today);
      expect(page.textContent).toContain('0 absent');
    });

    it('checks in and out, and lets the times be corrected', () => {
      const { page, press, fixture } = open('Day', StaffDayComponent);
      press('[aria-label="Check in Asha"]');
      const sent = () => service.saveMark.calls.mostRecent().args[0];
      expect(sent().Status).toBe('Present');
      expect(sent().CheckIn).toMatch(/^\d\d:\d\d$/);
      press('[aria-label="Check out Asha"]');
      expect(sent().CheckOut).toMatch(/^\d\d:\d\d$/);
      const came = page.querySelector<HTMLInputElement>('[aria-label="Asha came at"]')!;
      came.value = '06:25';
      came.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      expect(sent().CheckIn).toBe('06:25');
      expect(page.textContent).toContain('25 min late');
      const calls = service.saveMark.calls.count();
      came.dispatchEvent(new Event('blur'));
      expect(service.saveMark.calls.count()).toBe(calls);
    });

    it('sends changes one after the other', () => {
      const first = new Subject<any>();
      const second = new Subject<any>();
      service.saveMark.and.returnValues(first, second);
      const { component } = open('Day', StaffDayComponent);
      component.choose(1, 'Present');
      component.choose(1, 'Half day');
      expect(component.marks()[0].status).toBe('Half day');
      expect(second.observed).toBeFalse();
      first.complete();
      expect(second.observed).toBeTrue();
    });

    it('shows what is really saved after an error', () => {
      service.saveMark.and.returnValue(throwError(() => new Error()));
      const { component, press } = open('Day', StaffDayComponent);
      press('[data-status="Present"]');
      expect(toastr.error).toHaveBeenCalled();
      expect(component.marks()).toEqual([]);
      service.saveMark.and.returnValue(of(null));
      press('[data-status="Present"]');
      expect(component.marks().length).toBe(1);
    });

    it('goes back, but not into the future', () => {
      const { component } = open('Day', StaffDayComponent);
      component.move(1);
      expect(component.day()).toBe(today);
      component.move(-1);
      expect(service.getMarks.calls.mostRecent().args).toEqual([yesterday, yesterday]);
    });

    it('shows approved leave', () => {
      service.getLeaves.and.returnValue(of([leave(1, 1, 'Approved'), leave(2, 2, 'Requested')]));
      const { page } = open('Day', StaffDayComponent);
      expect(page.querySelectorAll('tbody .badge').length).toBe(1);
      expect(page.textContent).toContain('1 on leave, 1 not marked');
    });
  });

  it('shows the month', () => {
    const first = today.slice(0, 8) + '01';
    service.getMarks.and.returnValue(of([{ staffId: 1, date: first + 'T00:00:00', status: 'Present', checkIn: '06:00', checkOut: '14:00' }]));
    const { page, component } = open('Month', StaffMonthComponent);
    expect(service.getMarks.calls.mostRecent().args[0]).toBe(first);
    expect(page.querySelectorAll('.days tbody tr').length).toBe(2);
    expect(page.querySelector('.days tbody i')!.textContent).toBe('P');
    expect(component.rows()[0].hours).toBe(8);
    expect(component.isLatest()).toBeTrue();
  });

  describe('leave', () => {
    it('saves a request, but not twice for the same days', () => {
      const { component } = open('Leave', StaffLeaveComponent);
      component.save();
      const day = new Date(today + 'T00:00:00');
      component.form.patchValue({ staffId: 1, from: day, to: day });
      expect(component.form.hasError('clash')).toBeTrue();
      component.form.patchValue({ to: addDays(day, -1) });
      expect(component.form.hasError('order')).toBeTrue();
      component.save();
      expect(service.addLeave).not.toHaveBeenCalled();
      component.form.patchValue({ staffId: 2, to: day, reason: ' Fever ' });
      component.save();
      expect(service.addLeave).toHaveBeenCalledOnceWith({ LeaveId: 0, StaffId: 2, Kind: 'Sick leave', From: today, To: today, Reason: 'Fever', Status: 'Requested' });
      expect(component.open()).toBeFalse();
    });

    it('approves a request', () => {
      const { page, press } = open('Leave', StaffLeaveComponent);
      expect(page.textContent).toContain('Leave, 1 to decide');
      expect(page.textContent).toContain('1 working day');
      press('tbody .btn-primary');
      const sent = service.updateLeave.calls.mostRecent().args[0];
      expect([sent.LeaveId, sent.Status]).toEqual([1, 'Approved']);
    });

    it('asks before it deletes', () => {
      const { press } = open('Leave', StaffLeaveComponent);
      answer = false;
      press('tbody .btn-danger');
      expect(service.removeLeave).not.toHaveBeenCalled();
      answer = true;
      press('tbody .btn-danger');
      expect(service.removeLeave).toHaveBeenCalledOnceWith(1);
    });
  });
});
