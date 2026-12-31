import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { EnquiryService } from '../../../services/enquiry/enquiry.service';
import { toDay } from '../../../services/members/member-status';
import { PackageService } from '../../../services/package/package.service';
import { FollowUpComponent } from './follow-up/follow-up.component';
import { FollowUpsComponent } from './follow-ups.component';

const base = { lastName: 'Rao', contactNumber: 9000000001, email: '', gender: '', goal: 'Stay fit', source: 'Friend', packageId: null, note: 'First note', date: '2020-01-01', followUps: [], status: 'Open', nextType: 'Call' };
const enquiries = [
  { ...base, enquiryId: 1, firstName: 'Today', nextType: 'Visit', nextDate: toDay(new Date()), followUps: [{ date: '2020-01-02', type: 'Call', outcome: 'No answer', note: 'Second note' }] },
  { ...base, enquiryId: 2, firstName: 'Late', nextDate: '2020-01-01' },
  { ...base, enquiryId: 3, firstName: 'Member', status: 'Joined', nextType: null, nextDate: null },
  { ...base, enquiryId: 4, firstName: 'Gone', status: 'Lost', lostReason: 'Too expensive', nextType: null, nextDate: null },
] as any[];

describe('Follow ups', () => {
  let service: jasmine.SpyObj<EnquiryService>;

  beforeEach(() => {
    service = jasmine.createSpyObj('EnquiryService', ['getEnquiries', 'addFollowUp']);
    service.getEnquiries.and.returnValue(of(enquiries));
    service.addFollowUp.and.returnValue(of({}));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: EnquiryService, useValue: service },
        { provide: PackageService, useValue: { getPackages: () => of([]) } },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
  });

  describe('list', () => {
    it('shows who is due, the overdue first', () => {
      const fixture = TestBed.createComponent(FollowUpsComponent);
      const page: HTMLElement = fixture.nativeElement;
      fixture.detectChanges();
      fixture.detectChanges();
      expect(Array.from(page.querySelectorAll('h2')).map(h => h.textContent)).toEqual(['Overdue', 'Today']);
      expect(Array.from(page.querySelectorAll('dd')).map(d => d.textContent)).toEqual(['1', '1', '0', '0']);
      const rows = Array.from(page.querySelectorAll('li')).map(li => li.textContent!);
      expect(rows[0]).toContain('First note');
      expect(rows[1]).toContain('Second note');
      fixture.componentInstance.search.set('late');
      fixture.detectChanges();
      expect(page.querySelectorAll('li').length).toBe(1);
    });
  });

  describe('of one enquiry', () => {
    const open = (enquiryId: number) => {
      TestBed.overrideProvider(ActivatedRoute, { useValue: { paramMap: of(convertToParamMap({ enquiryId })), snapshot: {} } });
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const fixture = TestBed.createComponent(FollowUpComponent);
      fixture.detectChanges();
      fixture.detectChanges();
      return { fixture, navigate, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
    };
    const sent = () => service.addFollowUp.calls.mostRecent().args[0];

    it('starts with the planned contact and shows the history, the newest first', () => {
      const { component, page } = open(1);
      expect(component.form.value.type).toBe('Visit');
      expect(Array.from(page.querySelectorAll('ol b')).map(b => b.textContent)).toEqual(['Visit planned', 'Call: no answer', 'Enquiry']);
      expect(page.querySelector('.buttons .btn-primary')!.getAttribute('href')).toBe('/main/registration?enquiry=1');
    });

    it('saves the contact and plans the next one', () => {
      const { component, navigate } = open(1);
      component.save();
      expect(service.addFollowUp).not.toHaveBeenCalled();
      component.form.patchValue({ outcome: 'Interested', note: ' Liked it ', next: { type: 'Trial', date: new Date(2999, 0, 5) } });
      component.save();
      expect(sent().EnquiryId).toBe(1);
      expect(sent().Note).toBe('Liked it');
      expect(sent().NextType).toBe('Trial');
      expect(sent().NextDate!.toISOString()).toBe('2999-01-05T00:00:00.000Z');
      expect(sent().LostReason).toBeNull();
      expect(navigate).toHaveBeenCalledWith(['/main/followUps']);
    });

    it('asks for a reason instead of a date when they are not interested', () => {
      const { component, fixture, page } = open(2);
      component.form.patchValue({ outcome: 'Not interested' });
      fixture.detectChanges();
      expect(page.querySelector('app-next-step')).toBeNull();
      component.save();
      expect(service.addFollowUp).not.toHaveBeenCalled();
      component.form.patchValue({ reason: 'Too expensive' });
      component.save();
      expect(sent().LostReason).toBe('Too expensive');
      expect(sent().NextDate).toBeNull();
      expect(sent().NextType).toBeNull();
    });

    it('has no form for somebody who joined', () => {
      expect(open(3).page.querySelector('form')).toBeNull();
    });

    it('can contact a lost enquiry again', () => {
      const { page } = open(4);
      expect(page.querySelector('form')).not.toBeNull();
      expect(page.querySelector('ol')!.textContent).toContain('Too expensive');
    });

    it('says when there is no such enquiry', () => {
      expect(open(99).page.textContent).toContain('There is no such enquiry');
    });
  });
});
