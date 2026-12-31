import { DatePipe } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatMenuModule } from '@angular/material/menu';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AccessService } from '../../../../services/access/access.service';
import { LoginService } from '../../../../services/login/login.service';
import { LoginServicebase } from '../../../../services/proxy-api/login-service.base';
import { menuPageOf } from '../../../../services/access/access-rules';
import { IconComponent } from '../icon/icon.component';
import { SidePanelComponent } from '../side-panel/side-panel.component';

const savedChoice = 'side-panel';

/** The frame of every page: the side panel, the top bar and the page itself. */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [DatePipe, MatMenuModule, RouterLink, RouterOutlet, IconComponent, SidePanelComponent],
  providers: [{ provide: LoginServicebase, useClass: LoginService }],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  host: { '(document:keydown.control.k)': 'findPage($event)' }
})
export class SidebarComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(LoginServicebase);
  private readonly observer = inject(BreakpointObserver);
  private readonly panel = viewChild.required(SidePanelComponent);

  readonly me = inject(AccessService).me;
  readonly today = new Date();
  /** Name of the open page, as in the menu. */
  readonly title = signal(menuPageOf(this.router.url)?.displayName ?? '');

  readonly phone = this.matches('(max-width: 800px)');
  private readonly wide = this.matches('(min-width: 1200px)');
  /** What the user chose with the menu button. Until then the width of the window decides. */
  private readonly choice = signal(typeof localStorage === 'undefined' ? null : localStorage.getItem(savedChoice));
  readonly rail = computed(() => !this.phone() && (this.choice() ? this.choice() === 'rail' : !this.wide()));
  /** On a phone: the panel is over the page. */
  readonly drawer = signal(false);

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.title.set(menuPageOf(this.router.url)?.displayName ?? '');
      this.drawer.set(false);
    });
  }

  toggleMenu(): void {
    if (this.phone()) {
      this.drawer.update(open => !open);
      return;
    }
    const next = this.rail() ? 'open' : 'rail';
    this.choice.set(next);
    localStorage.setItem(savedChoice, next);
  }

  findPage(event: Event): void {
    event.preventDefault();
    this.drawer.set(this.phone());
    // On a phone the panel can take the focus only after it has become visible.
    setTimeout(() => this.panel().focusSearch(), this.phone() ? 50 : 0);
  }

  logout(): void {
    this.authService.LogOut();
  }

  private matches(query: string) {
    return toSignal(this.observer.observe(query).pipe(map(state => state.matches)), { initialValue: false });
  }
}
