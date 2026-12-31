import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { ClassService } from '../../../services/classes/class.service';
import { toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { PackageService } from '../../../services/package/package.service';
import { PtService } from '../../../services/personal-training/pt.service';
import { PersonalTrainingComponent } from './personal-training.component';
import { PlanFormComponent } from './plan-form/plan-form.component';
import { TrainingPlanComponent } from './training-plan/training-plan.component';

const now = new Date();
const day = (days: number) => toDay(addDays(now, days));
const session = (sessionId: number, days: number, status: string, start = '18:00') => ({ sessionId, date: day(days), start, minutes: 60, status });
const base = { trainer: 'Sam', goal: '', startDate: day(-30), endDate: day(30) };
const plans = [
  { ...base, planId: 1, userId: 1, memberName: 'Asha Rao', sessionCount: 8, sessions: [session(1, -5, 'Done'), session(2, -1, 'Planned'), session(3, 2, 'Planned')] },
  { ...base, planId: 2, userId: 2, memberName: 'Ravi Rao', sessionCount: 2, sessions: [session(4, 0, 'Done')], trainer: 'Priya' },
  { ...base, planId: 3, userId: 3, memberName: 'Old Rao', sessionCount: 1, sessions: [session(5, -9, 'Missed')] },
] as any[];
const members = [1, 2, 4].map(userId => ({ userId, firstName: `M${userId}`, lastName: 'Rao', contactNumber: 9000000000 + userId, startDate: '2020-01-01', endDate: '2999-12-31' })) as any[];

describe('Personal training', () => {
  let service: jasmine.SpyObj<PtService>;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('PtService', ['getPlans', 'add', 'update', 'remove', 'addSession', 'setStatus', 'cancelSession']);
    service.getPlans.and.returnValue(of(plans));
    [service.add, service.update, service.remove, service.addSession, service.setStatus, service.cancelSession].forEach(s => s.and.returnValue(of({ planId: 9 })));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: PtService, useValue: service },
        { provide: ClassService, useValue: { getClasses: () => of([]) } },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  const start = <T>(fixture: ComponentFixture<T>) => {
    fixture.detectChanges();
    fixture.detectChanges();
    return {
      fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement,
      form: () => fixture.debugElement.query(By.directive(PlanFormComponent)).componentInstance as PlanFormComponent
    };
  };
  const press = (fixture: ComponentFixture<unknown>, text: string) => {
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(b => b.textContent!.trim() === text)!.click();
    fixture.detectChanges();
  };

  describe('list', () => {
    const open = () => start(TestBed.createComponent(PersonalTrainingComponent));

    it('shows what is used and left, the fewest left first', () => {
      const { page, component, fixture } = open();
      const rows = () => Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent!);
      expect(rows().length).toBe(2);
      expect(rows()[0]).toContain('Ravi Rao');
      expect(rows()[0]).toContain('1 of 2');
      expect(rows()[0]).toContain('Almost used up');
      expect(rows()[1]).toContain('1 of 8');
      component.onlyRunning.set(false);
      component.search.set('old sam');
      fixture.detectChanges();
      expect(rows().length).toBe(1);
      expect(rows()[0]).toContain('Used up');
    });

    it('marks a session that was forgotten', () => {
      const { page, fixture } = open();
      expect(page.querySelectorAll('li').length).toBe(2);
      expect(page.querySelector('li')!.textContent).toContain('Not marked yet');
      press(fixture, 'Done');
      expect(service.setStatus).toHaveBeenCalledOnceWith(2, 'Done');
      expect(service.getPlans).toHaveBeenCalledTimes(2);
    });

    it('assigns a trainer and opens the new plan', () => {
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const { component, fixture, form } = open();
      press(fixture, 'Assign a trainer');
      component.member.set(members[2]);
      fixture.detectChanges();
      const count = fixture.nativeElement.querySelector('#count') as HTMLElement;
      expect(count.closest('.choices')).toBeNull(); // inputs in there are invisible
      form().save();
      expect(service.add).not.toHaveBeenCalled();
      form().form.patchValue({ trainer: ' priya ', count: 12, start: new Date(2999, 0, 1), end: new Date(2998, 0, 1) });
      form().save();
      expect(service.add).not.toHaveBeenCalled();
      form().form.patchValue({ end: new Date(2999, 1, 1) });
      form().save();
      expect(service.add).toHaveBeenCalledOnceWith({ PlanId: 0, UserId: 4, Trainer: 'Priya', Goal: '', SessionCount: 12, StartDate: '2999-01-01', EndDate: '2999-02-01' });
      expect(navigate).toHaveBeenCalledWith(['/main/ptSessions', 9]);
    });

    it('says when the member still has sessions', () => {
      const { component, fixture, page } = open();
      component.adding.set(true);
      component.member.set(members[0]);
      fixture.detectChanges();
      expect(page.querySelector('.warn')!.textContent).toContain('still has sessions with Sam');
    });

    it('says when loading fails', () => {
      service.getPlans.and.returnValue(throwError(() => new Error()));
      expect(open().page.textContent).toContain('could not be loaded');
    });
  });

  describe('of one member', () => {
    const open = (planId: number) => {
      TestBed.overrideProvider(ActivatedRoute, { useValue: { paramMap: of(convertToParamMap({ planId })), snapshot: {} } });
      return start(TestBed.createComponent(TrainingPlanComponent));
    };

    it('counts the sessions', () => {
      expect(Array.from(open(1).page.querySelectorAll('dd')).map(d => d.textContent)).toEqual(['1', '2', '5', '8']);
    });

    it('plans a session when the trainer has time', () => {
      const { component, fixture, page } = open(1);
      component.addSession();
      expect(service.addSession).not.toHaveBeenCalled();
      component.form.patchValue({ date: addDays(now, 2), start: '18:30' });
      fixture.detectChanges();
      expect(page.querySelector('aside')!.textContent).toContain('Sam trains Asha Rao from 18:00 to 19:00');
      component.addSession();
      expect(service.addSession).not.toHaveBeenCalled();
      component.form.patchValue({ start: '19:00' });
      component.addSession();
      expect(service.addSession).toHaveBeenCalledOnceWith({ PlanId: 1, Date: day(2), Start: '19:00', Minutes: 60 });
      expect(component.form.value.start).toBe('19:00');
    });

    it('does not plan after the last day of the plan', () => {
      const { component } = open(1);
      component.form.patchValue({ date: addDays(now, 31), start: '10:00' });
      component.addSession();
      expect(service.addSession).not.toHaveBeenCalled();
    });

    it('has no form when every session is used', () => {
      expect(open(3).page.querySelector('aside form')).toBeNull();
    });

    it('cannot become smaller than the sessions it has', () => {
      const { fixture, form, page } = open(1);
      press(fixture, 'Change');
      form().form.patchValue({ count: 2 });
      form().save();
      expect(service.update).not.toHaveBeenCalled();
      form().form.patchValue({ count: 3 });
      form().save();
      expect(service.update.calls.mostRecent().args[0].SessionCount).toBe(3);
      fixture.detectChanges();
      expect(page.querySelector('app-plan-form')).toBeNull();
    });

    it('deletes a plan only when nothing is used, and asks first', () => {
      const { fixture, page, component } = open(1);
      press(fixture, 'Change');
      expect(page.querySelector('app-plan-form .btn-danger')).toBeNull();
      spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      answer = false;
      component.remove();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      component.remove();
      expect(service.remove).toHaveBeenCalledOnceWith(1);
    });

    it('says when there is no such plan', () => {
      expect(open(99).page.textContent).toContain('There is no such training');
    });
  });
});
