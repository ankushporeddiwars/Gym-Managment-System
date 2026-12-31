import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { AttendanceService } from '../../../services/attendance/attendance.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { PackageService } from '../../../services/package/package.service';
import { IVisit } from '../../dataModels/models/IVisit';
import { AttendanceHistoryComponent } from './attendance-history.component';

const now = new Date();
const today = toDay(now);
const base = { lastName: 'Rao', contactNumber: 9000000001, endDate: '2999-12-31' };
const members = [
  { ...base, userId: 1, firstName: 'Asha', startDate: '2020-01-01' },
  { ...base, userId: 2, firstName: 'Ravi', startDate: '2020-01-01' },
  { ...base, userId: 3, firstName: 'New', startDate: toDay(addDays(now, -10)) },
] as any[];
const visits = [{ visitId: 1, userId: 1, memberName: 'Asha Rao', checkIn: `${today}T07:00:00`, checkOut: `${today}T08:00:00` }];

describe('Attendance history', () => {
  let getVisits: jasmine.Spy;
  let fixture: ComponentFixture<AttendanceHistoryComponent>;
  let page: HTMLElement;

  beforeEach(() => {
    getVisits = jasmine.createSpy().and.returnValue(of(visits));
    TestBed.configureTestingModule({
      providers: [
        { provide: AttendanceService, useValue: { getVisits } },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
      ]
    });
    fixture = TestBed.createComponent(AttendanceHistoryComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    fixture.detectChanges();
  });

  const heads = () => Array.from(page.querySelectorAll('h2')).map(h => h.textContent!.trim());

  it('shows the month, and the visits of a chosen day', () => {
    expect(heads()[1]).toBe('Members this month');
    const column = page.querySelectorAll<HTMLButtonElement>('app-visit-chart button')[now.getDate() - 1];
    expect(column.getAttribute('aria-label')).toContain(': 1 visit');
    column.click();
    fixture.detectChanges();
    expect(heads()[1]).toContain('Visits on');
    expect(page.querySelector('tbody')!.textContent).toContain('1 h 0 min');
    column.click();
    fixture.detectChanges();
    expect(heads()[1]).toBe('Members this month');
  });

  it('lists members who stopped coming', () => {
    const rows = () => Array.from(page.querySelectorAll('section:last-of-type tbody tr')).map(r => r.textContent!);
    expect(rows().length).toBe(2);
    expect(rows()[0]).toContain('More than 60 days ago');
    expect(rows()[1]).toContain('Never came');
    fixture.componentInstance.limit.set(14);
    fixture.detectChanges();
    expect(rows().length).toBe(1);
  });

  it('ignores a slow answer for a month that is no longer shown', () => {
    const answers: Subject<IVisit[]>[] = [];
    getVisits.and.callFake(() => answers[answers.push(new Subject<IVisit[]>()) - 1]);
    fixture.componentInstance.move(-1);
    fixture.componentInstance.move(-1);
    answers[1].next([]);
    answers[0].next(visits);
    expect(fixture.componentInstance.visits()).toEqual([]);
    const first = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    expect(getVisits.calls.mostRecent().args).toEqual([toDay(first), toDay(new Date(first.getFullYear(), first.getMonth() + 1, 0))]);
  });

  it('does not go past this month', () => {
    const next = page.querySelector<HTMLButtonElement>('[aria-label="Next month"]')!;
    expect(next.disabled).toBeTrue();
    fixture.componentInstance.move(-1);
    fixture.detectChanges();
    expect(next.disabled).toBeFalse();
  });
});
