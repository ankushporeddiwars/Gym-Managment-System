import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { ClassService } from '../../../services/classes/class.service';
import { toDay } from '../../../services/members/member-status';
import { PtService } from '../../../services/personal-training/pt.service';
import { StaffService } from '../../../services/staff/staff.service';
import { IStaff } from '../../dataModels/models/IStaff';
import { StaffDocumentsComponent } from './staff-documents/staff-documents.component';
import { StaffFormComponent } from './staff-form/staff-form.component';
import { StaffProfileComponent } from './staff-profile/staff-profile.component';
import { StaffComponent } from './staff.component';

const person = (staffId: number, name: string, role: string, extra: Partial<IStaff> = {}): IStaff => ({
  staffId, name, role, contactNumber: 9000000100 + staffId, email: '', address: '', emergencyContact: '', joinedOn: '2020-01-01T00:00:00',
  leftOn: null, salary: 20000, note: '', shifts: [], ...extra
});
const everyDay = [1, 2, 3, 4, 5, 6, 7];
const staff = [
  person(1, 'Coach Sam', 'Trainer', { shifts: [{ days: everyDay, start: '00:00', end: '23:59' }] }),
  person(2, 'Asha', 'Front desk'),
  person(3, 'Old Hand', 'Cleaner', { leftOn: '2021-01-31' }),
];
const file = { documentId: 4, staffId: 1, kind: 'Contract', fileName: 'contract.pdf', size: 2048, addedOn: '2026-01-01' };

describe('Staff', () => {
  let service: jasmine.SpyObj<StaffService>;
  let navigate: jasmine.Spy;
  let answer: boolean;

  beforeEach(() => {
    service = jasmine.createSpyObj('StaffService', ['getStaff', 'add', 'update', 'remove', 'getDocuments', 'getFile', 'addDocument', 'removeDocument']);
    service.getStaff.and.returnValue(of(staff));
    service.getDocuments.and.returnValue(of([file]));
    service.add.and.returnValue(of({ staffId: 9 }));
    [service.update, service.remove, service.addDocument, service.removeDocument].forEach(s => s.and.returnValue(of(null)));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideNoopAnimations(),
        { provide: StaffService, useValue: service },
        { provide: ClassService, useValue: { getClasses: () => of([{ classId: 1, name: 'HIIT', trainer: 'coach sam', room: '', days: [2, 4], start: '07:00', minutes: 30, capacity: 5 }]) } },
        { provide: PtService, useValue: { getPlans: () => of([
          { planId: 5, memberName: 'Ravi Rao', trainer: 'Coach Sam', goal: 'Run', endDate: '2999-01-01', sessions: [] },
          { planId: 6, memberName: 'Past Member', trainer: 'Coach Sam', goal: '', endDate: '2020-01-01', sessions: [] }]) } },
        { provide: MatDialog, useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  const open = <T>(type: new (...args: any[]) => T, params: object = {}) => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { paramMap: of(convertToParamMap(params)), snapshot: {} } });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };
  const rows = (page: HTMLElement) => Array.from(page.querySelectorAll('tbody tr')).map(r => r.textContent!);

  describe('list', () => {
    it('shows who works here, and who left', () => {
      const { page, component, fixture } = open(StaffComponent);
      expect(rows(page).length).toBe(2);
      expect(rows(page)[0]).toContain('No shift');
      expect(rows(page)[1]).toContain('On shift now');
      component.part.set('Left');
      fixture.detectChanges();
      expect(rows(page).length).toBe(1);
      expect(rows(page)[0]).toContain('31/01/2021');
    });

    it('shows the week, by role', () => {
      const { page, component, fixture } = open(StaffComponent);
      component.part.set('Shifts');
      component.role.set('Trainer');
      fixture.detectChanges();
      expect(rows(page).length).toBe(1);
      expect(page.querySelectorAll('tbody td').length).toBe(9);
      expect(rows(page)[0]).toContain('00:00 – 23:59');
    });

    it('says when loading fails', () => {
      service.getStaff.and.returnValue(throwError(() => new Error()));
      expect(open(StaffComponent).page.textContent).toContain('could not be loaded');
    });
  });

  describe('profile', () => {
    it('shows the classes and the members of a trainer', () => {
      const text = open(StaffProfileComponent, { staffId: 1 }).page.textContent!;
      expect(text).toContain('Tue, Thu, 07:00 – 07:30');
      expect(text).toContain('Ravi Rao');
      expect(text).not.toContain('Past Member');
    });

    it('asks before it deletes', () => {
      const { component } = open(StaffProfileComponent, { staffId: 2 });
      answer = false;
      component.remove();
      expect(service.remove).not.toHaveBeenCalled();
      answer = true;
      component.remove();
      expect(service.remove).toHaveBeenCalledOnceWith(2);
      expect(navigate).toHaveBeenCalledWith(['/main/staff']);
    });

    it('says when there is no such person', () => {
      expect(open(StaffProfileComponent, { staffId: 99 }).page.textContent).toContain('not in the staff list');
    });
  });

  describe('documents', () => {
    const openDocuments = () => {
      const opened = open(StaffProfileComponent, { staffId: 1 });
      return { ...opened, documents: opened.fixture.debugElement.query(By.directive(StaffDocumentsComponent)).componentInstance as StaffDocumentsComponent };
    };

    it('adds a file', async () => {
      const { documents, page } = openDocuments();
      expect(page.textContent).toContain('contract.pdf, 2 KB');
      await documents.add('ID proof', new File(['hello'], 'id.PDF'));
      expect(service.addDocument).toHaveBeenCalledOnceWith({
        StaffId: 1, Kind: 'ID proof', FileName: 'id.PDF', Size: 5, AddedOn: toDay(new Date()), Content: btoa('hello')
      });
      expect(documents.busy()).toBeFalse();
    });

    it('refuses other, empty and large files', async () => {
      const { documents } = openDocuments();
      for (const bad of [new File(['x'], 'page.html'), new File([], 'a.pdf'), new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'a.png')]) {
        await documents.add('Other', bad);
        expect(documents.problem()).withContext(bad.name).not.toBe('');
      }
      expect(service.addDocument).not.toHaveBeenCalled();
    });

    it('downloads a file with its own name', async () => {
      service.getFile.and.returnValue(of({ content: btoa('hello') }));
      const make = spyOn(URL, 'createObjectURL').and.returnValue('blob:test');
      let name = '';
      spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) { name = this.download; });
      openDocuments().documents.download(file);
      const blob = make.calls.mostRecent().args[0] as Blob;
      expect(name).toBe('contract.pdf');
      expect(blob.type).toBe('application/pdf');
      expect(await blob.text()).toBe('hello');
    });

    it('asks before it deletes a file', () => {
      const { documents } = openDocuments();
      answer = false;
      documents.remove(file);
      expect(service.removeDocument).not.toHaveBeenCalled();
      answer = true;
      documents.remove(file);
      expect(service.removeDocument).toHaveBeenCalledOnceWith(4);
    });
  });

  describe('form', () => {
    it('adds somebody', () => {
      const { component } = open(StaffFormComponent);
      component.save();
      expect(service.add).not.toHaveBeenCalled();
      component.form.patchValue({ name: ' Rhea ', role: 'Trainer', contactNumber: '9000000200', joinedOn: new Date(2026, 0, 5) });
      component.addShift();
      component.toggle(0, 6);
      component.save();
      expect(service.add).toHaveBeenCalledOnceWith({
        StaffId: 0, Name: 'Rhea', Role: 'Trainer', ContactNumber: 9000000200, Email: '', Address: '', EmergencyContact: '', JoinedOn: '2026-01-05',
        LeftOn: null, Salary: null, SessionPay: null, Note: '', Shifts: [{ Days: [1, 2, 3, 4, 5], Start: '06:00', End: '14:00' }]
      });
      expect(navigate).toHaveBeenCalledWith(['/main/staff', 9]);
    });

    it('keeps the pay for a training session only for trainers', () => {
      const { component, fixture, page } = open(StaffFormComponent);
      component.form.patchValue({ name: 'Rhea', role: 'Trainer', contactNumber: '9000000200', sessionPay: 300 });
      fixture.detectChanges();
      expect(page.querySelector('#sessionPay')).not.toBeNull();
      component.save();
      expect(service.add.calls.mostRecent().args[0].SessionPay).toBe(300);
      component.form.patchValue({ role: 'Cleaner' });
      component.save();
      expect(service.add.calls.mostRecent().args[0].SessionPay).toBeNull();
    });

    it('refuses a name that is taken', () => {
      const { component } = open(StaffFormComponent);
      component.form.patchValue({ name: ' coach SAM ' });
      expect(component.form.controls.name.hasError('known')).toBeTrue();
    });

    it('refuses shifts at the same time or without days', () => {
      const { component, fixture, page } = open(StaffFormComponent, { staffId: 2 });
      component.addShift();
      component.addShift();
      component.save();
      expect(service.update).not.toHaveBeenCalled();
      component.toggle(1, 1);
      component.shifts.at(1).patchValue({ start: '13:00', end: '18:00' });
      component.save();
      fixture.detectChanges();
      expect(service.update).not.toHaveBeenCalled();
      expect(page.textContent).toContain('overlap on Monday');
      component.shifts.at(1).patchValue({ start: '14:00' });
      component.save();
      expect(service.update).toHaveBeenCalled();
    });

    it('notes the last working day, but not one before the first', () => {
      const { component } = open(StaffFormComponent, { staffId: 1 });
      component.form.patchValue({ leftOn: new Date(2019, 0, 1) });
      component.save();
      expect(service.update).not.toHaveBeenCalled();
      component.form.patchValue({ leftOn: new Date(2026, 11, 31) });
      component.save();
      const sent = service.update.calls.mostRecent().args[0];
      expect([sent.StaffId, sent.Name, sent.JoinedOn, sent.LeftOn, sent.Shifts.length]).toEqual([1, 'Coach Sam', '2020-01-01', '2026-12-31', 1]);
    });
  });
});
