import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../config/api-endpoint-settings';
import { JwtAuthInterceptor } from './jwt-auth.interceptor';
import { problemText } from '../../services/server-problem';

describe('JwtAuthInterceptor', () => {
  let cookies: Record<string, string>;
  let router: jasmine.SpyObj<Router>;
  let toastr: jasmine.SpyObj<ToastrService>;
  let http: HttpClient;
  let server: HttpTestingController;
  const refuse = (path: string, status: number, title?: string) => {
    let message = '';
    http.get(environment.endPointUrl + path).subscribe({ error: error => message = error.message });
    server.expectOne(environment.endPointUrl + path).flush(title ? { title } : null, { status, statusText: 'No' });
    return message;
  };

  beforeEach(() => {
    cookies = { token: 't', user: 'sam', gymCode: 'iron-temple', sellerToken: 's' };
    router = jasmine.createSpyObj('Router', ['navigate']);
    toastr = jasmine.createSpyObj('ToastrService', ['info']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([JwtAuthInterceptor])), provideHttpClientTesting(),
        { provide: Router, useValue: router }, { provide: ToastrService, useValue: toastr },
        { provide: CookieService, useValue: { get: (name: string) => cookies[name] ?? '', check: (name: string) => name in cookies, delete: (name: string) => delete cookies[name] } },
      ]
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  });

  it('shows the reason of the server, and our own words for everything else', () => {
    const shown = (status: number, body: object | null) => {
      let text = '';
      http.get(environment.endPointUrl + 'api/Package/1').subscribe({ error: error => text = problemText(error, 'Our words') });
      server.expectOne(environment.endPointUrl + 'api/Package/1').flush(body, { status, statusText: 'No' });
      return text;
    };
    expect(shown(409, { title: 'This package is in use.' })).toBe('This package is in use.');
    expect(shown(400, { title: 'One or more validation errors occurred.', errors: { Fee: ['x'] } })).toBe('Our words');
    expect(shown(500, { title: 'An error occurred' })).toBe('Our words');
    expect(shown(503, null)).toBe('Our words');
  });

  it('goes to the login of the gym once when the sign-in is over', () => {
    refuse('api/GymProfile', 401);
    refuse('api/AppUser/Me', 401);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/gym', 'iron-temple', 'login']);
    expect(toastr.info).toHaveBeenCalledTimes(1);
    expect(cookies).toEqual({ sellerToken: 's' });
  });

  it('signs out only the seller when that sign-in is over', () => {
    refuse('api/Seller/Client', 401);
    expect(router.navigate).toHaveBeenCalledOnceWith(['/clients/login']);
    expect(cookies['token']).toBe('t');
    expect(cookies['sellerToken']).toBeUndefined();
  });

  it('stays signed in after other errors and passes on the reason', () => {
    expect(refuse('api/AppUser', 409, 'This username is taken.')).toBe('This username is taken.');
    expect(refuse('api/AppUser', 500)).toBe('Service Unavailable');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(cookies['token']).toBe('t');
  });
});
