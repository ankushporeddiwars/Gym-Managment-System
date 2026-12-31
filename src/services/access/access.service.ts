import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { IMyAccess } from '../../app/dataModels/models/IAppUser';
import { blockedLinksCss, homeOf, visibleMenu } from './access-rules';
import { AppUserService } from './app-user.service';

/** What the signed-in user can see. The server must check the same, because a browser can be tricked. */
@Injectable({ providedIn: 'root' })
export class AccessService {
  private readonly service = inject(AppUserService);
  private readonly document = inject(DOCUMENT);

  readonly me = signal<IMyAccess | null>(null);
  readonly menu = computed(() => this.me() ? visibleMenu(this.me()!) : []);
  readonly home = computed(() => this.me() && homeOf(this.me()!));

  /** Asks the server only once after signing in. */
  load(): Observable<IMyAccess> {
    const me = this.me();
    return me ? of(me) : this.reload();
  }

  reload(): Observable<IMyAccess> {
    return this.service.getMyAccess().pipe(tap(me => {
      this.me.set(me);
      this.blockLinks(blockedLinksCss(me));
    }));
  }

  /** Before somebody else signs in. */
  clear(): void {
    this.me.set(null);
    this.blockLinks('');
  }

  private blockLinks(css: string): void {
    let style = this.document.getElementById('blocked-links');
    if (!style) {
      style = this.document.createElement('style');
      style.id = 'blocked-links';
      this.document.head.appendChild(style);
    }
    style.textContent = css;
  }
}
