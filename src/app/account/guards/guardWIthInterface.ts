//Below is the old approch that was implemented using Interface

import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { AccessService } from '../../../services/access/access.service';
import { canOpen, homeOf, menuPageOf } from '../../../services/access/access-rules';
import { GymService } from '../../../services/gym/gym.service';
import { LoginService } from '../../../services/login/login.service';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate,CanActivateChild{
  isLoggedIn = false;
  constructor(private loginService: LoginService,
    private router: Router,
    private toastrService :ToastrService,
    private access: AccessService,
    private gym: GymService) {
  }

  canActivate(): boolean {
    this.isLoggedIn = this.loginService.getCookieValue('token') ? true : false;
    if (this.isLoggedIn) {
      return true;
    }
    else {
      //return this.router.parseUrl('/login');      
       this.router.navigate(['/login']);
       return false
    }
  }

  /** Signed in, and allowed to see this page. Otherwise the first own page opens. */
  canActivateChild(_: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean | UrlTree> | boolean | UrlTree {
    this.isLoggedIn = this.loginService.getCookieValue('token') ? true : false;
    const login = this.router.parseUrl('/login');
    if (!this.isLoggedIn) {
      return login;
    }
    return forkJoin([this.access.load(), this.gym.load()]).pipe(
      map(([me]) => {
        if (canOpen(state.url, me)) {
          return true;
        }
        const home = homeOf(me);
        if (!home) {
          this.toastrService.error('You do not have access to any page. Ask your admin.');
          return login;
        }
        // After signing in the dashboard is tried first. That needs no message.
        if (!state.url.startsWith('/main/dashboard')) {
          this.toastrService.error(`You do not have access to ${menuPageOf(state.url)!.displayName}`);
        }
        return this.router.parseUrl(home);
      }),
      catchError(() => {
        this.toastrService.error('Your access could not be loaded. Please sign in again.');
        return of(login);
      }));
  }
}
