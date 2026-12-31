import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { AllUserService } from '../../../services/allUsers/all-user.service';
import { MeasurementService } from '../../../services/measurements/measurement.service';
import { toDay } from '../../../services/members/member-status';
import { addDays, fromDay } from '../../../services/members/membership-dates';
import { PackageService } from '../../../services/package/package.service';
import { BodyProgressComponent } from './body-progress.component';
import { MeasurementFormComponent } from './measurement-form/measurement-form.component';
import { MemberProgressComponent } from './member-progress/member-progress.component';

const today = toDay(new Date());
const ago = (days: number) => toDay(addDays(new Date(), -days));
const measured = (measurementId: number, date: string, weight: number, waist: number | null = null) =>
  ({ measurementId, userId: 1, date, weight, bodyFat: null, chest: null, waist, hips: null, arm: null, thigh: null, note: '' });
const members = [1, 2].map(userId => ({ userId, firstName: `M${userId}`, lastName: 'Rao', height: 170, weight: 70, contactNumber: 9000000000 + userId, startDate: '2020-01-01', endDate: '2999-12-31' })) as any[];

describe('Body progress', () => {
  let service: jasmine.SpyObj<MeasurementService>;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('MeasurementService', ['getMeasurements', 'add', 'update', 'remove']);
    // Not in order, and one with a time, as an API may send them
    service.getMeasurements.and.returnValue(of([measured(3, ago(1), 67.5, 80), measured(1, ago(60) + 'T00:00:00', 70), measured(2, ago(30), 69)]));
    [service.add, service.update, service.remove].forEach(s => s.and.returnValue(of(null)));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: MeasurementService, useValue: service },
        { provide: AllUserService, useValue: { getAllUserDetails: () => of(members) } },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  const open = <T>(type: new (...args: any[]) => T, params: object = {}) => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { paramMap: of(convertToParamMap(params)), snapshot: {} } });
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };

  describe('overview', () => {
    it('shows who was measured, and whose turn it is', () => {
      const { page, component, fixture } = open(BodyProgressComponent);
      const rows = () => Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent);
      expect(rows().length).toBe(1);
      expect(rows()[0]).toContain('67.5 kg');
      expect(rows()[0]).toContain('−2.5 kg');
      component.showDue.set(true);
      fixture.detectChanges();
      expect(rows().length).toBe(1);
      expect(rows()[0]).toContain('M2 Rao');
      expect(rows()[0]).toContain('Never');
    });

    it('opens the member who is chosen', () => {
      const { component } = open(BodyProgressComponent);
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      component.open(members[1]);
      expect(navigate).toHaveBeenCalledWith(['/main/bodyProgress', 2]);
    });

    it('says when loading fails', () => {
      service.getMeasurements.and.returnValue(throwError(() => new Error()));
      expect(open(BodyProgressComponent).page.textContent).toContain('could not be loaded');
    });
  });

  describe('one member', () => {
    it('shows the newest numbers, and the chosen one in the chart', () => {
      const { page, fixture } = open(MemberProgressComponent, { userId: 1 });
      expect(service.getMeasurements).toHaveBeenCalledOnceWith(1);
      const tiles = page.querySelectorAll<HTMLButtonElement>('.tiles button');
      expect(Array.from(tiles).map(t => t.querySelector('span')!.textContent)).toEqual(['Weight', 'BMI', 'Waist']);
      expect(tiles[0].textContent).toContain('−2.5 since the start');
      expect(page.querySelectorAll('.dot').length).toBe(3);
      expect(page.querySelector('.chart')!.getAttribute('aria-label')).toBe('Weight: from 70 to 67.5 kg, measured 3 times');
      tiles[2].click();
      fixture.detectChanges();
      expect(page.querySelectorAll('.dot').length).toBe(1);
      expect(page.querySelector('tbody tr')!.textContent).toContain('67.5 kg');
    });

    it('never shows the numbers of another member', () => {
      expect(open(MemberProgressComponent, { userId: 2 }).page.querySelector('.dot')).toBeNull();
    });

    it('says when a member was not measured yet', () => {
      service.getMeasurements.and.returnValue(of([]));
      expect(open(MemberProgressComponent, { userId: 2 }).page.textContent).toContain('M2 was not measured yet. Weight at registration: 70 kg.');
    });

    it('says when there is no such member', () => {
      expect(open(MemberProgressComponent, { userId: 99 }).page.textContent).toContain('There is no such member');
    });

    it('asks before it deletes a measurement', () => {
      const { page } = open(MemberProgressComponent, { userId: 1 });
      const button = page.querySelector<HTMLButtonElement>('tbody .btn-danger')!;
      answer = false;
      button.click();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      button.click();
      expect(service.remove).toHaveBeenCalledOnceWith(3);
    });
  });

  describe('form', () => {
    const openForm = (what: any) => {
      const opened = open(MemberProgressComponent, { userId: 1 });
      opened.component.show(what);
      tick();
      opened.fixture.detectChanges();
      tick();
      return { ...opened, form: opened.fixture.debugElement.query(By.directive(MeasurementFormComponent)).componentInstance as MeasurementFormComponent };
    };

    it('saves a new measurement', fakeAsync(() => {
      const { form, component } = openForm('new');
      form.save();
      expect(service.add).not.toHaveBeenCalled();
      form.values.patchValue({ weight: 6.7 });
      form.save();
      expect(service.add).not.toHaveBeenCalled();
      form.values.patchValue({ weight: 67.2, waist: 79 });
      form.save();
      expect(service.add).toHaveBeenCalledOnceWith({
        MeasurementId: 0, UserId: 1, Date: today, Weight: 67.2, BodyFat: null, Chest: null, Waist: 79, Hips: null, Arm: null, Thigh: null, Note: ''
      });
      expect(component.editing()).toBeNull();
    }));

    it('refuses a day that was measured already, or is in the future', fakeAsync(() => {
      const { form, fixture } = openForm('new');
      form.values.patchValue({ weight: 67 });
      form.form.controls.date.setValue(fromDay(ago(30)));
      form.save();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('This day has a measurement already');
      form.form.controls.date.setValue(addDays(new Date(), 1));
      form.save();
      expect(service.add).not.toHaveBeenCalled();
    }));

    it('changes a measurement', fakeAsync(() => {
      const { form } = openForm(measured(2, ago(30), 69));
      expect(form.form.valid).toBeTrue();
      form.values.patchValue({ weight: 68.8 });
      form.save();
      const sent = service.update.calls.mostRecent().args[0];
      expect([sent.MeasurementId, sent.Date, sent.Weight]).toEqual([2, ago(30), 68.8]);
    }));
  });
});
