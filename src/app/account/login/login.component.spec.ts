import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { CookieService } from 'ngx-cookie-service';

import { LoginComponent } from './login.component';
import { gymSettings } from '../../../config/gym-settings';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideToastr()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const type = (id: string, value: string) => {
    const input = page.querySelector<HTMLInputElement>('#' + id)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = () => {
    page.querySelector<HTMLButtonElement>('.submit')!.click();
    fixture.detectChanges();
  };

  it('shows the gym name from the settings', () => {
    expect(page.textContent).toContain(gymSettings.name);
  });

  it('asks for missing details without calling the API', () => {
    submit();
    expect(page.querySelector('#username-error')).toBeTruthy();
    expect(page.querySelector('#password-error')).toBeTruthy();
  });

  it('signs in and opens the dashboard', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const setCookie = spyOn(TestBed.inject(CookieService), 'set');
    type('username', 'asha');
    type('password', 'secret');
    submit();
    const request = http.expectOne(r => r.url.endsWith('api/Authenticate/login'));
    expect(JSON.parse(request.request.body)).toEqual({ Username: 'asha', Password: 'secret' });
    request.flush({ user: { userName: 'asha' }, token: 't', refresh_Token: 'r' });
    expect(setCookie.calls.allArgs().some(args => args[0] === 'token' && args[1] === 't')).toBeTrue();
    expect(navigate).toHaveBeenCalledWith(['/main/dashboard']);
  });

  it('shows a message when sign-in fails', () => {
    type('username', 'asha');
    type('password', 'wrong');
    submit();
    http.expectOne(r => r.url.endsWith('api/Authenticate/login')).flush('', { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(page.querySelector('.error')?.textContent).toContain('could not sign you in');
    expect(page.querySelector<HTMLButtonElement>('.submit')!.disabled).toBeFalse();
  });
});
