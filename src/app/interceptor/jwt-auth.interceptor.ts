import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject, Injector, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../config/api-endpoint-settings';
import { CookieService } from 'ngx-cookie-service';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { LoginService } from '../../services/login/login.service';
import { ServerProblem } from '../../services/server-problem';
import { sellerCookie, SellerService, sellerUrl } from '../../services/seller/seller.service';

export const JwtAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const loggingService = inject(LoginService);
  const injector = inject(Injector);
  const inBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  // Handle request
  request = addAuthHeader(loggingService, request);
  return next(request).pipe(catchError(error => {
    if (error?.status === 401 && inBrowser && request.url.startsWith(environment.endPointUrl)) {
      signInAgain(injector, request.url.startsWith(sellerUrl));
    }
    const { title, errors } = error?.error ?? {};
    // "errors" is a list of fields for programmers.
    return throwError(() => title && !errors && [400, 403, 404, 409].includes(error.status)
      ? new ServerProblem(title) : new Error(errors ? 'Please check what you entered' : title ?? 'Service Unavailable'));
  }));
}

/** The sign-in is over: too old, switched off, or the password was changed. Several calls can end like this at the same moment. */
function signInAgain(injector: Injector, isSeller: boolean): void {
  const cookies = injector.get(CookieService);
  if (!cookies.check(isSeller ? sellerCookie : 'token')) {
    return;
  }
  // Only now: these need the HttpClient themselves.
  if (isSeller) {
    injector.get(SellerService).logout();
    injector.get(Router).navigate(['/clients/login']);
  } else {
    injector.get(LoginService).LogOut();
  }
  injector.get(ToastrService).info('Please sign in again');
}

export const addAuthHeader = (loggingService: LoginService, request?: HttpRequest<any>, newToken?: string) => {

  let token: string = '';
  if (newToken) {
    token = newToken;
  } else {
    token = loggingService?.getCookieValue(request?.url.startsWith(sellerUrl) ? sellerCookie : 'token');
  }

  if (token) {
    request = request!.clone({ headers: request!.headers.set('Authorization', 'Bearer ' + token) });
  }

  if (!request?.url.includes('/upload') && !request!.headers.has('Content-Type')) {
    request = request!.clone({ headers: request!.headers.set('Content-Type', 'application/json; charset=utf-8') });
  }

  request = request!.clone({ headers: request!.headers.set('Accept', 'application/json') });
  return request;
}

export const handleResponseError = (error: HttpErrorResponse, request: HttpRequest<any>, next: HttpHandlerFn, loggingService: LoginService) => {
  let errorMsg = '';
  // Business error
  if (error.status === 400) {
    errorMsg = ErrorMessage(error);
  }
  // Invalid token error
  else if (error.status === 401) {
    logout(loggingService);
    errorMsg = ErrorMessage(error);
    return throwError(() => new Error('User Unauthorized'));
    // this.handle401Error(request, next);
  }
  else if (error.status === 0) {
    logout(loggingService);
    return throwError(() => new Error('Service Unavailable'));
  }
  // Access denied error
  else if (error.status === 403) {
    errorMsg = ErrorMessage(error);
    logout(loggingService);
  }
  // Server error
  else if (error.status === 500) {
    errorMsg = ErrorMessage(error);
  }
  // Maintenance error
  else if (error.status === 503) {
    // Show message
    // Redirect to the maintenance page
    errorMsg = ErrorMessage(error);
  }
  return throwError(() => errorMsg);
}

export const logout = (loggingService: LoginService) => {
  loggingService.LogOut();
}

export const ErrorMessage = (requestError: HttpErrorResponse): string => {
  let errorMsg = '';
  if (requestError.error instanceof ErrorEvent) {
    errorMsg = `Error: ${requestError.error.message}`;
  } else {
    errorMsg = `Error Code: ${requestError.status}, Message: ${requestError.message}`;
  }
  console.error(errorMsg);
  return errorMsg;
}