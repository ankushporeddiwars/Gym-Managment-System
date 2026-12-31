import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { afterNextRender, Component, ElementRef, inject, NgZone, OnDestroy, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SeoService } from '../../../services/seo/seo.service';
import { finalize, Subscription } from 'rxjs';
import { CookieService } from 'ngx-cookie-service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { LoginServicebase } from '../../../services/proxy-api/login-service.base';
import { AccessService } from '../../../services/access/access.service';
import { cleanCode } from '../../../services/gym/gym-page';
import { gymCookie, GymService } from '../../../services/gym/gym.service';
import { LoginService } from '../../../services/login/login.service';
import { LoginCredentials } from '../../dataModels/loginCredentials';
import { gymSettings } from '../../../config/gym-settings';
import { IPublicGym } from '../../dataModels/models/IGym';
import type { BarbellScene, PlayState } from './barbell-scene';

/** The gym that signed in last on this device. */
const lastGym = 'gym-code';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  providers: [{
    provide: LoginServicebase, useClass: LoginService
  }],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnDestroy {

  readonly texts = gymSettings;
  /** From the address /gym/<code>/login. Empty on /login, where the code is typed. */
  readonly code = cleanCode(inject(ActivatedRoute).snapshot.paramMap.get('code') ?? '');
  readonly gym = signal<IPublicGym | null>(null);
  readonly unknownGym = signal(false);
  readonly loginError = signal('');
  readonly submitted = signal(false);
  readonly busy = signal(false);
  readonly showPassword = signal(false);

  /** False when the device cannot draw 3D: a still picture is shown instead. */
  readonly has3d = signal(true);
  readonly playState = signal<PlayState>('playing');
  readonly playLabels: Record<PlayState, string> = { playing: 'Pause', paused: 'Play', done: 'Replay' };

  subscription?: Subscription;

  loginForm = new FormGroup({
    GymCode: new FormControl(this.code || (typeof localStorage === 'undefined' ? '' : localStorage.getItem(lastGym) ?? ''), {
      nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)]
    }),
    Username: new FormControl('', { nonNullable: true, validators: Validators.required }),
    Password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('barCanvas');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('barStage');
  private readonly zone = inject(NgZone);
  private readonly access = inject(AccessService);
  private readonly gyms = inject(GymService);
  private scene?: BarbellScene;
  private destroyed = false;

  constructor(private loginService: LoginServicebase,
    private cookieService: CookieService,
    private router: Router,
    private toastrService: ToastrService,
    seo: SeoService) {
    seo.set({ title: 'Gym login' });
    if (this.code) {
      this.gyms.getPublicGym(this.code).pipe(takeUntilDestroyed()).subscribe({
        next: gym => {
          this.gym.set(gym);
          this.unknownGym.set(!gym);
          seo.set({ title: gym ? `${gym.name}, login` : 'Gym login' });
        },
        // Only the name is missing then. Signing in still works.
        error: () => undefined,
      });
    }
    // Browser only: this never runs while the page is rendered on the server.
    afterNextRender(() => this.zone.runOutsideAngular(() => this.startScene()));
  }

  userLogin(): void {
    this.submitted.set(true);
    this.loginError.set('');
    if (this.loginForm.invalid || this.busy()) {
      return;
    }

    const loginModel: LoginCredentials = this.loginForm.getRawValue();
    loginModel.GymCode = cleanCode(loginModel.GymCode);
    this.busy.set(true);

    this.subscription = this.loginService
      .login(loginModel)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (res: any) => {
          if (res?.isSwitchedOff) {
            this.loginError.set('This gym is switched off. Please contact the company you bought the application from.');
          } else if (res) {
            this.submitted.set(false);
            this.loginForm.reset();
            this.setAuthToken(res, loginModel.GymCode);
            this.access.clear();
            this.gyms.clear();
            this.router.navigate(['/main/dashboard']);
          } else {
            this.loginError.set(this.code ? 'That username and password do not match. Check both and try again. After 10 wrong tries you have to wait 15 minutes.'
              : 'That gym code, username and password do not match. Check them and try again. After 10 wrong tries you have to wait 15 minutes.');
            this.toastrService.error('Invalid username and password combination');
          }
        },
        error: () => {
          this.loginError.set('We could not sign you in. Check your details and try again.');
          this.toastrService.error('An error occurred during login');
        },
      });
  }

  isMissing(field: 'GymCode' | 'Username' | 'Password'): boolean {
    return this.submitted() && this.loginForm.controls[field].invalid;
  }

  toggleAnimation(): void {
    this.zone.runOutsideAngular(() => this.scene?.toggle());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.subscription?.unsubscribe();
    this.scene?.dispose();
  }

  setAuthToken(res: any, gymCode: string) {
    this.cookieService.set(gymCookie, gymCode, { expires: 10, path: '/', sameSite: `Strict`, secure: true });
    localStorage.setItem(lastGym, gymCode);
    this.cookieService.set('user', res.user.userName, { expires: 10, path: '/', sameSite: `Strict`, secure: true })
    this.cookieService.set('legalEntityId', '1', { expires: 10, path: '/', sameSite: `Strict`, secure: true })
    this.cookieService.set('token', res.token, { expires: 10, path: '/', sameSite: `Strict`, secure: true });
    this.cookieService.set('refreshToken', res.refresh_Token, { expires: 10, path: '/', sameSite: `Strict`, secure: true });
  }

  private async startScene(): Promise<void> {
    try {
      // Loaded on demand, so the form is usable before the 3D code arrives.
      const { BarbellScene } = await import('./barbell-scene');
      // The weights are printed on the plates in this font; do not wait long for it.
      await Promise.race([
        document.fonts.load('900 40px Archivo', '25 KG').catch(() => undefined),
        new Promise(resolve => setTimeout(resolve, 1200)),
      ]);
      if (this.destroyed) {
        return;
      }
      this.scene = new BarbellScene(this.canvas().nativeElement, this.stage().nativeElement, {
        loop: this.texts.loopAnimation,
        onState: state => this.zone.run(() => this.playState.set(state)),
      });
    } catch {
      this.zone.run(() => this.has3d.set(false));
    }
  }
}
