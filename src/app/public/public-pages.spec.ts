import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { ToastrService } from 'ngx-toastr';
import { of, throwError } from 'rxjs';
import { gymSettings } from '../../config/gym-settings';
import { GymService } from '../../services/gym/gym.service';
import { IGymProfile, IPublicGym } from '../dataModels/models/IGym';
import { GymCodeInterceptor, gymHeader } from '../interceptor/gym-code.interceptor';
import { maxPhotos, WebsiteComponent } from '../main/website/website.component';
import { FindGymComponent } from './find-gym/find-gym.component';
import { GymEnquiryComponent } from './gym-enquiry/gym-enquiry.component';
import { GymPageComponent } from './gym-page/gym-page.component';

const profile: IGymProfile = {
  code: 'iron-temple', name: 'Iron Temple', headline: 'Train hard', about: 'Old school', logo: '', cover: '', features: ['Parking'], address: '1 Main Road', city: 'Pune',
  photos: [{ url: 'a.jpg', caption: 'Hall' }, { url: 'b.jpg', caption: '' }], phone: '9000000100', email: '', instagram: '', facebook: '',
  hours: [{ days: 'Daily', time: '6 AM to 10 PM' }], theme: 'orange', showPrices: true, isPublished: true
};
const gym: IPublicGym = { ...profile, packages: [{ id: 3, package: 'Gym', months: '1 Month', fee: 1000 }] };

describe('Public pages', () => {
  let service: any;
  let city: string | undefined;
  let toastr: jasmine.SpyObj<ToastrService>;
  const button = (page: HTMLElement, text: string) => Array.from(page.querySelectorAll('button')).find(b => b.textContent!.includes(text))!;

  describe('with a gym', () => {
    beforeEach(() => {
      city = undefined;
      service = {
        ...jasmine.createSpyObj('GymService', ['findGyms', 'getPublicGym', 'sendEnquiry', 'load', 'save']), profile: () => profile
      };
      service.findGyms.and.returnValue(of([profile]));
      service.getPublicGym.and.returnValue(of(gym));
      service.sendEnquiry.and.returnValue(of(null));
      service.load.and.returnValue(of(profile));
      service.save.and.returnValue(of(null));
      toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'info']);
      const params = convertToParamMap({ code: 'Iron-Temple' });
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          { provide: ActivatedRoute, useValue: { paramMap: of(params), get snapshot() {
            return { paramMap: city ? convertToParamMap({ city }) : params, queryParamMap: convertToParamMap({ q: 'pune' }) };
          } } },
          { provide: GymService, useValue: service },
          { provide: ToastrService, useValue: toastr },
        ]
      });
    });

    const open = <T>(type: Type<T>, inputs: Record<string, unknown> = {}) => {
      const fixture = TestBed.createComponent(type);
      Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
      fixture.detectChanges();
      return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
    };

    it('searches with the words from the address, then while typing', fakeAsync(() => {
      const { fixture, component, page } = open(FindGymComponent);
      expect(service.findGyms).toHaveBeenCalledOnceWith('pune');
      expect(page.querySelector('li a')!.getAttribute('href')).toBe('/gym/iron-temple');
      service.findGyms.and.returnValue(of([]));
      component.type('mum');
      component.type('mumbai ');
      tick(300);
      fixture.detectChanges();
      expect(service.findGyms.calls.allArgs()).toEqual([['pune'], ['mumbai']]);
      expect(page.textContent).toContain('No gym found');
    }));

    it('can search again after an error', () => {
      service.findGyms.and.returnValue(throwError(() => new Error()));
      const { fixture, page } = open(FindGymComponent);
      service.findGyms.and.returnValue(of([profile]));
      button(page, 'Try again').click();
      fixture.detectChanges();
      expect(page.querySelectorAll('li').length).toBe(1);
    });

    it('shows the gym in its colors, with a way to log in', () => {
      const { page } = open(GymPageComponent);
      expect(service.getPublicGym).toHaveBeenCalledWith('iron-temple');
      expect(page.getAttribute('data-theme')).toBe('orange');
      ['Train hard', 'Old school', 'Parking', '6 AM to 10 PM', '₹1,000', '1 Main Road, Pune'].forEach(text => expect(page.textContent).toContain(text));
      expect(page.querySelector('header .gym-button')!.getAttribute('href')).toBe('/gym/iron-temple/login');
      expect(page.querySelectorAll('.grid img').length).toBe(2);
    });

    const canonical = () => document.querySelector('link[rel=canonical]')?.getAttribute('href');

    it('lists one city, without gyms that only have its name', () => {
      city = 'pune';
      service.findGyms.and.returnValue(of([profile, { ...profile, code: 'other', city: 'Mumbai', address: 'Pune Road' }]));
      const { page } = open(FindGymComponent);
      expect(page.querySelectorAll('li').length).toBe(1);
      expect(page.querySelector('h1')!.textContent).toBe('Gyms in Pune');
      expect(document.title).toBe('Gyms in Pune');
      expect(canonical()).toMatch(/\/gyms\/pune$/);
    });

    it('keeps an empty city out of Google', () => {
      city = 'nowhere';
      service.findGyms.and.returnValue(of([]));
      expect(open(FindGymComponent).page.textContent).toContain('No gym here yet');
      expect(canonical()).toBeUndefined();
    });

    it('describes the gym for Google, but not while it is hidden', () => {
      open(GymPageComponent);
      expect(canonical()).toMatch(/\/gym\/iron-temple$/);
      expect(JSON.parse(document.getElementById('page-data')!.textContent!).name).toBe('Iron Temple');
      service.getPublicGym.and.returnValue(of({ ...gym, isPublished: false }));
      open(GymPageComponent);
      expect(canonical()).toBeUndefined();
      expect(document.querySelector('meta[name=robots]')!.getAttribute('content')).toBe('noindex');
    });

    it('puts the chosen package into the form', () => {
      const { fixture, page } = open(GymPageComponent);
      button(page, 'Ask about it').click();
      fixture.detectChanges();
      expect(page.querySelector<HTMLSelectElement>('#package')!.selectedOptions[0].textContent).toContain('Gym, 1 Month');
    });

    it('offers only the login while the page is hidden', () => {
      service.getPublicGym.and.returnValue(of({ ...gym, isPublished: false }));
      const { page } = open(GymPageComponent);
      expect(page.querySelector('app-gym-enquiry')).toBeNull();
      expect(page.textContent).not.toContain('Old school');
      expect(page.querySelector('header .gym-button')).toBeTruthy();
    });

    it('tells an unknown gym from a failed call', () => {
      service.getPublicGym.and.returnValue(of(null));
      expect(open(GymPageComponent).page.textContent).toContain('No gym here');
      service.getPublicGym.and.returnValue(throwError(() => new Error()));
      expect(open(GymPageComponent).page.textContent).toContain('Please try again');
    });

    it('sends an enquiry to this gym only when it is complete', () => {
      const { fixture, component, page } = open(GymEnquiryComponent, { gym, packageId: 3 });
      component.form.patchValue({ firstName: ' Meera ', phone: '12' });
      component.send();
      expect(service.sendEnquiry).not.toHaveBeenCalled();
      component.form.patchValue({ phone: '90000 00009' });
      component.send();
      expect(service.sendEnquiry).toHaveBeenCalledOnceWith('iron-temple', {
        FirstName: 'Meera', LastName: '', ContactNumber: 9000000009, Email: '', Goal: '', PackageId: 3, Note: ''
      });
      fixture.detectChanges();
      expect(page.textContent).toContain('Thank you, Meera');
    });

    it('keeps what was typed when sending fails', () => {
      service.sendEnquiry.and.returnValue(throwError(() => new Error()));
      const { component } = open(GymEnquiryComponent, { gym });
      component.form.patchValue({ firstName: 'Meera', phone: '9000000009' });
      component.send();
      expect(component.failed()).toBeTrue();
      expect(component.form.value.firstName).toBe('Meera');
    });

    it('edits the page and leaves out empty lines', () => {
      const { component } = open(WebsiteComponent);
      expect(component.changed()).toBeFalse();
      component.set({ name: ' Iron Temple 2 ' });
      component.addHours();
      component.addFeature({ value: 'parking' } as HTMLInputElement);
      component.addFeature({ value: ' Boxing ring ' } as HTMLInputElement);
      component.moveUp(1);
      expect(component.changed()).toBeTrue();
      component.save();
      const saved: IGymProfile = service.save.calls.mostRecent().args[0];
      expect(saved).toEqual({
        ...profile, name: 'Iron Temple 2', features: ['Parking', 'Boxing ring'], photos: [profile.photos[1], profile.photos[0]]
      });
    });

    it('does not save a wrong page and keeps a limited number of photos', () => {
      const { component } = open(WebsiteComponent);
      component.addPhotos(Array(20).fill('x.jpg'));
      expect(component.value()!.photos.length).toBe(maxPhotos);
      component.set({ city: '' });
      component.save();
      expect(service.save).not.toHaveBeenCalled();
      component.undo();
      expect(component.value()).toEqual(profile);
    });
  });

  describe('gym service', () => {
    let http: HttpTestingController;
    let code: string;
    const before = { ...gymSettings };

    beforeEach(() => {
      code = 'iron-temple';
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([GymCodeInterceptor])), provideHttpClientTesting(),
          { provide: CookieService, useValue: { get: () => code } },
        ]
      });
      http = TestBed.inject(HttpTestingController);
    });
    afterEach(() => {
      Object.assign(gymSettings, before);
      http.verify();
    });

    it('names the signed-in gym in every call, but not in public ones', () => {
      const gyms = TestBed.inject(GymService);
      gyms.load().subscribe();
      const own = http.expectOne(r => r.url.endsWith('api/GymProfile'));
      expect(own.request.headers.get(gymHeader)).toBe('iron-temple');
      own.flush(profile);
      gyms.getPublicGym('other-gym').subscribe();
      const other = http.expectOne(r => r.url.endsWith('api/Public/Gym/other-gym'));
      expect(other.request.headers.has(gymHeader)).toBeFalse();
      other.flush(null);
    });

    it('puts the name on receipts, asks once, and again for the next gym', () => {
      const gyms = TestBed.inject(GymService);
      gyms.load().subscribe();
      http.expectOne(r => r.url.endsWith('api/GymProfile')).flush(profile);
      expect(gymSettings.name).toBe('Iron Temple');
      expect(gymSettings.address).toBe('1 Main Road, Pune');
      gyms.load().subscribe();
      http.expectNone(r => r.url.endsWith('api/GymProfile'));
      gyms.clear();
      gyms.load().subscribe();
      http.expectOne(r => r.url.endsWith('api/GymProfile')).flush({ ...profile, name: 'Other' });
      expect(gymSettings.name).toBe('Other');
    });
  });
});
