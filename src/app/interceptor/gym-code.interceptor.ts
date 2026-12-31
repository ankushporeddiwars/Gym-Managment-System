import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { environment } from '../../config/api-endpoint-settings';
import { gymCookie } from '../../services/gym/gym.service';

export const gymHeader = 'X-Gym-Code';

/** Tells the API which gym every call is for. The API must check that the signed-in user belongs to it. */
export const GymCodeInterceptor: HttpInterceptorFn = (request, next) => {
  const code = inject(CookieService).get(gymCookie);
  // Public pages have the code in their address: it may be another gym than the one that is signed in. The seller belongs to no gym.
  const isOwn = request.url.startsWith(environment.endPointUrl) && !/^api\/(Public|Seller)\//.test(request.url.slice(environment.endPointUrl.length));
  return next(code && isOwn ? request.clone({ setHeaders: { [gymHeader]: code } }) : request);
};
