import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { clientProblems, isOverdue, newPassword, suggestCode, welcomeText } from '../../../services/seller/client-rules';
import { sellerCookie, sellerGuard, SellerService } from '../../../services/seller/seller.service';
import { IClient } from '../../dataModels/models/IClient';
import { GymCodeInterceptor, gymHeader } from '../../interceptor/gym-code.interceptor';
import { JwtAuthInterceptor } from '../../interceptor/jwt-auth.interceptor';
import { ClientFormComponent } from '../client-form/client-form.component';
import { SellerLoginComponent } from '../seller-login/seller-login.component';
import { ClientsComponent } from './clients.component';

@Component({ standalone: true, template: '' })
class EmptyComponent { }

const client = (code: string, change: Partial<IClient> = {}): IClient => ({
  code, name: code.toUpperCase(), city: 'Pune', contactName: '', phone: '', email: '', adminUserName: 'admin', paidUntil: null, note: '', isActive: true,
  createdOn: '2026-01-01', memberCount: 3, ...change
});
const clients = [client('iron'), client('bold', { paidUntil: '2020-01-31' }), client('calm', { isActive: false, paidUntil: '2020-01-31' })];

describe('client rules', () => {
  it('makes a free code from a name', () => {
    expect(suggestCode(' Fit & Fine Gym, Puné ', [])).toBe('fit-fine-gym-pune');
    expect(suggestCode('Iron', ['iron', 'iron-2'])).toBe('iron-3');
    expect(suggestCode('!!', [''])).toBe('');
  });

  it('checks a new client, but not the fixed parts of an old one', () => {
    expect(clientProblems(client('iron'), 'x'.repeat(8), true, [])).toEqual({});
    expect(clientProblems(client('iron'), 'x'.repeat(8), true, ['iron']).code).toContain('Another');
    expect(clientProblems(client('iron'), '', false, ['iron'])).toEqual({});
    ['ab', 'Iron', 'iron-', 'a b c'].forEach(code => expect(clientProblems(client(code), 'x'.repeat(8), true, []).code).toBeTruthy());
    expect(Object.keys(clientProblems(client('iron', { name: ' ', phone: 'x', email: 'x', adminUserName: 'a b' }), 'short', true, [])).sort())
      .toEqual(['adminUserName', 'email', 'name', 'password', 'phone']);
  });

  it('is overdue after the last paid day, unless it is switched off', () => {
    expect(isOverdue(client('a', { paidUntil: '2026-01-31' }), '2026-01-31')).toBeFalse();
    expect(isOverdue(client('a', { paidUntil: '2026-01-31' }), '2026-02-01')).toBeTrue();
    expect(isOverdue(clients[2], '2026-02-01')).toBeFalse();
  });

  it('suggests a different password each time', () => {
    expect(newPassword()).toMatch(/^[a-zA-Z2-9]{12}$/);
    expect(newPassword()).not.toBe(newPassword());
  });

  it('writes what the client needs', () => {
    expect(welcomeText(clients[0], 'pass', 'https://x.example')).toContain('https://x.example/gym/iron/login\nUsername: admin\nPassword: pass');
  });
});

describe('Clients', () => {
  let service: any;
  let answer: boolean;

  beforeEach(() => {
    answer = true;
    service = { ...jasmine.createSpyObj('SellerService', ['login', 'logout', 'getClients', 'addClient', 'updateClient']), isSignedIn: true };
    service.getClients.and.returnValue(of(clients));
    service.addClient.and.returnValue(of(null));
    service.updateClient.and.returnValue(of(null));
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        provideRouter([{ path: 'clients/login', component: EmptyComponent }, { path: 'clients', component: EmptyComponent, canActivate: [sellerGuard] }]),
        { provide: SellerService, useValue: service },
        { provide: ToastrService, useValue: jasmine.createSpyObj('ToastrService', ['success', 'error']) },
      ]
    });
    TestBed.overrideProvider(MatDialog, { useValue: { open: () => ({ componentInstance: {}, afterClosed: () => of(answer) }) } });
  });

  const open = <T>(type: Type<T>, inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(type);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, page: fixture.nativeElement as HTMLElement };
  };

  it('lists, filters and finds clients', () => {
    const { component } = open(ClientsComponent);
    expect(component.shown().map(c => c.code)).toEqual(['bold', 'calm', 'iron']);
    expect(component.filters().map(f => f.count)).toEqual([3, 2, 1, 1]);
    component.filter.set('Overdue');
    expect(component.shown().map(c => c.code)).toEqual(['bold']);
    component.filter.set('All');
    component.search.set('pune iro');
    expect(component.shown().map(c => c.code)).toEqual(['iron']);
  });

  it('asks before switching off, but not before switching on', () => {
    const { component } = open(ClientsComponent);
    answer = false;
    component.turn(clients[0]);
    expect(service.updateClient).not.toHaveBeenCalled();
    answer = true;
    component.turn(clients[0]);
    expect(service.updateClient.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ Code: 'iron', IsActive: false, AdminPassword: null }));
    answer = false;
    component.turn(clients[2]);
    expect(service.updateClient.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ Code: 'calm', IsActive: true }));
  });

  it('creates a client, whose code follows the name until it is typed', () => {
    const { component } = open(ClientFormComponent, { client: client('', { name: '' }), taken: ['iron'] });
    component.setName('Iron');
    expect(component.value()!.code).toBe('iron-2');
    component.setCode('Iron-Pune');
    component.setName('Iron Gym ');
    expect(component.value()!.code).toBe('iron-pune');
    const saved = jasmine.createSpy();
    component.saved.subscribe(saved);
    component.save();
    const sent = service.addClient.calls.mostRecent().args[0];
    expect(sent).toEqual(jasmine.objectContaining({ Code: 'iron-pune', Name: 'Iron Gym', AdminUserName: 'admin', IsActive: true }));
    expect(sent.AdminPassword.length).toBe(12);
    expect(saved.calls.mostRecent().args[0].password).toBe(sent.AdminPassword);
  });

  it('keeps code and password of an old client', () => {
    const { component, page } = open(ClientFormComponent, { client: clients[0], taken: ['iron'] });
    expect(page.querySelector<HTMLInputElement>('#code')!.readOnly).toBeTrue();
    component.setName('New name');
    component.save();
    expect(service.updateClient.calls.mostRecent().args[0]).toEqual(jasmine.objectContaining({ Code: 'iron', Name: 'New name', AdminPassword: null }));
  });

  it('shows the login details only after a new password', () => {
    const { component, page, fixture } = open(ClientsComponent);
    component.saved({ client: clients[0], password: '' });
    expect(component.welcome()).toBeNull();
    component.saved({ client: clients[0], password: 'secret-1' });
    fixture.detectChanges();
    expect(page.querySelector('pre')!.textContent).toContain('secret-1');
  });

  it('signs in and refuses a wrong password', async () => {
    const { component } = open(SellerLoginComponent);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.login(' ', 'x');
    expect(service.login).not.toHaveBeenCalled();
    service.login.and.returnValue(of(false));
    component.login('seller', 'x');
    expect(component.error()).toContain('do not match');
    service.login.and.returnValue(of(true));
    component.login('seller', 'x');
    expect(navigate).toHaveBeenCalledOnceWith(['/clients']);
  });

  it('opens only after signing in', async () => {
    const router = TestBed.inject(Router);
    service.isSignedIn = false;
    await router.navigateByUrl('/clients');
    expect(router.url).toBe('/clients/login');
    service.isSignedIn = true;
    await router.navigateByUrl('/clients');
    expect(router.url).toBe('/clients');
  });
});

describe('seller calls', () => {
  it('use the token of the seller and name no gym', () => {
    const cookies: Record<string, string> = { token: 'gym-token', gymCode: 'iron', [sellerCookie]: 'seller-token' };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([GymCodeInterceptor, JwtAuthInterceptor])), provideHttpClientTesting(), provideRouter([]),
        { provide: CookieService, useValue: { get: (key: string) => cookies[key] ?? '' } },
      ]
    });
    const http = TestBed.inject(HttpTestingController);
    const headers = () => {
      TestBed.inject(SellerService).getClients().subscribe();
      const call = http.expectOne(r => r.url.endsWith('api/Seller/Client'));
      call.flush([]);
      return call.request.headers;
    };
    expect(headers().get('Authorization')).toBe('Bearer seller-token');
    expect(headers().has(gymHeader)).toBeFalse();
    cookies[sellerCookie] = '';
    expect(headers().has('Authorization')).toBeFalse();
  });
});
