import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, switchMap } from 'rxjs';
import { AccessService } from '../../../../services/access/access.service';
import { allPages, alwaysOn } from '../../../../services/access/access-rules';
import { AppUserService } from '../../../../services/access/app-user.service';
import { PagePickerComponent } from '../../user-roles/page-picker/page-picker.component';
import { problemText } from '../../../../services/server-problem';

/** Switches pages off for the whole gym, such as the store when there is none. */
@Component({
  selector: 'app-menu-settings',
  standalone: true,
  imports: [PagePickerComponent, RouterLink],
  template: `
    <section class="sheet">
      <h2>Menu</h2>
      <p>Untick what your gym does not use. It disappears for everybody, also for admins, and nothing is deleted.
        What a single person sees is set in <a routerLink="/main/userRoles">Users &amp; Roles</a>.</p>
      <app-page-picker [pages]="shown()" (pagesChange)="draft.set($event)" [fixed]="fixed" />
      <div class="form-actions">
        <button type="button" class="btn btn-primary" [disabled]="busy() || !draft()" (click)="save()">Save menu</button>
        @if (draft()) { <button type="button" class="btn btn-secondary" (click)="draft.set(null)">Undo changes</button> }
      </div>
    </section>
  `,
  styles: `p { color: var(--gym-muted); }`
})
export class MenuSettingsComponent {
  private readonly access = inject(AccessService);
  private readonly service = inject(AppUserService);
  private readonly toastr = inject(ToastrService);

  readonly fixed = allPages.filter(path => alwaysOn.includes(path));
  /** What is ticked now but not saved yet. */
  readonly draft = signal<string[] | null>(null);
  readonly shown = computed(() => this.draft() ?? allPages.filter(path => !this.access.me()?.hiddenPages.includes(path)));
  readonly busy = signal(false);

  save(): void {
    const shown = this.shown();
    this.busy.set(true);
    this.service.saveHiddenPages(allPages.filter(path => !shown.includes(path)))
      .pipe(switchMap(() => this.access.reload()), finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.draft.set(null);
          this.toastr.success('Menu saved');
        },
        error: problem => this.toastr.error(problemText(problem, 'The menu could not be saved')),
      });
  }
}
