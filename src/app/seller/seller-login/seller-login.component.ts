import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { SeoService } from '../../../services/seo/seo.service';
import { SellerService } from '../../../services/seller/seller.service';

/** Signs in the seller of the application. Users of a gym have their own login. */
@Component({
  selector: 'app-seller-login',
  standalone: true,
  template: `
    <main class="content">
      <form class="sheet" (submit)="$event.preventDefault(); login(name.value, pass.value)" novalidate>
        <h2>Clients, sign in</h2>
        <p>Only for the seller of the application.</p>
        <label for="username" class="matHeading">Username</label>
        <input #name id="username" class="form-control" autocomplete="username" autocapitalize="none" spellcheck="false" />
        <label for="password" class="matHeading">Password</label>
        <input #pass id="password" type="password" class="form-control" autocomplete="current-password" />
        @if (error()) { <div class="field-error" role="alert">{{ error() }}</div> }
        <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </main>
  `,
  styles: `
    :host { display: grid; place-items: center; min-height: 100vh; padding: 1rem; background: var(--gym-page); color: var(--gym-ink); font-family: var(--gym-font); }
    main { width: min(100%, 25rem); }
    p { color: var(--gym-muted); }
    input { margin-bottom: 1rem; }
    button { width: 100%; margin-top: 0.5rem; }
  `
})
export class SellerLoginComponent {
  private readonly service = inject(SellerService);
  private readonly router = inject(Router);
  readonly error = signal('');
  readonly busy = signal(false);

  constructor() {
    inject(SeoService).set({ title: 'Clients, sign in' });
  }

  login(userName: string, password: string): void {
    if (this.busy()) {
      return;
    }
    if (!userName.trim() || !password) {
      this.error.set('Enter your username and password.');
      return;
    }
    this.error.set('');
    this.busy.set(true);
    this.service.login(userName.trim(), password).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: ok => ok ? this.router.navigate(['/clients']) : this.error.set('That username and password do not match.'),
      error: () => this.error.set('We could not sign you in. Please try again.'),
    });
  }
}
