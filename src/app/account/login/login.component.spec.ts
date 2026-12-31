import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { provideToastr } from 'ngx-toastr';
import { CookieService } from 'ngx-cookie-service';

import { LoginComponent } from './login.component';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let page: HTMLElement;
  let http: HttpTestingController;
  let code: string | undefined;

  afterEach(() => localStorage.removeItem('gym-code'));

  const open = async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideToastr(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(code ? { code } : {}) } } }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
    fixture.detectChanges();
  };

  beforeEach(() => {
    code = undefined;
    localStorage.removeItem('gym-code');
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

  const answerGym = (gym: object | null) => {
    http.expectOne(r => r.url.endsWith('api/Public/Gym/iron-temple')).flush(gym);
    fixture.detectChanges();
  };

  it('shows the gym of the address and asks for no code', async () => {
    code = 'Iron-Temple';
    await open();
    answerGym({ code: 'iron-temple', name: 'Iron Temple', logo: '' });
    expect(page.querySelector('.name')!.textContent).toContain('Iron Temple');
    expect(page.querySelector('#gymCode')).toBeNull();
  });

  it('asks for the code when there is no such gym', async () => {
    code = 'iron-temple';
    await open();
    answerGym(null);
    expect(page.querySelector('.error')!.textContent).toContain('no gym');
    expect(page.querySelector('#gymCode')).toBeTruthy();
  });

  it('asks for missing details without calling the API', async () => {
    await open();
    submit();
    expect(page.querySelector('#code-error')).toBeTruthy();
    expect(page.querySelector('#username-error')).toBeTruthy();
    expect(page.querySelector('#password-error')).toBeTruthy();
  });

  it('signs in and opens the dashboard', async () => {
    await open();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const setCookie = spyOn(TestBed.inject(CookieService), 'set');
    type('username', 'asha');
    type('password', 'secret');
    type('gymCode', ' Iron-Temple ');
    submit();
    const request = http.expectOne(r => r.url.endsWith('api/Authenticate/login'));
    expect(JSON.parse(request.request.body)).toEqual({ GymCode: 'iron-temple', Username: 'asha', Password: 'secret' });
    request.flush({ user: { userName: 'asha' }, token: 't', refresh_Token: 'r' });
    expect(setCookie.calls.allArgs().some(args => args[0] === 'token' && args[1] === 't')).toBeTrue();
    expect(setCookie.calls.allArgs().some(args => args[0] === 'gymCode' && args[1] === 'iron-temple')).toBeTrue();
    expect(localStorage.getItem('gym-code')).toBe('iron-temple');
    expect(navigate).toHaveBeenCalledWith(['/main/dashboard']);
  });

  it('explains when the gym is switched off', async () => {
    await open();
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    type('gymCode', 'iron-temple');
    type('username', 'asha');
    type('password', 'secret');
    submit();
    http.expectOne(r => r.url.endsWith('api/Authenticate/login')).flush({ isSwitchedOff: true });
    fixture.detectChanges();
    expect(page.querySelector('.error')?.textContent).toContain('switched off');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows a message when sign-in fails', async () => {
    await open();
    type('gymCode', 'iron-temple');
    type('username', 'asha');
    type('password', 'wrong');
    submit();
    http.expectOne(r => r.url.endsWith('api/Authenticate/login')).flush('', { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(page.querySelector('.error')?.textContent).toContain('could not sign you in');
    expect(page.querySelector<HTMLButtonElement>('.submit')!.disabled).toBeFalse();
  });
});
