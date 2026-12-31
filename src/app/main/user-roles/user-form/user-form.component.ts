import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { finalize, map, Observable, of, switchMap } from 'rxjs';
import { AccessService } from '../../../../services/access/access.service';
import { userNameProblem } from '../../../../services/access/access-rules';
import { AppUserService } from '../../../../services/access/app-user.service';
import { IAccessTemplate, IAppUser } from '../../../dataModels/models/IAppUser';
import { IStaff } from '../../../dataModels/models/IStaff';
import { PagePickerComponent } from '../page-picker/page-picker.component';
import { problemText } from '../../../../services/server-problem';

/** Adds or changes somebody who can sign in. A template fills in the pages. */
@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [PagePickerComponent],
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.scss'
})
export class UserFormComponent {
  private readonly service = inject(AppUserService);
  private readonly toastr = inject(ToastrService);
  readonly access = inject(AccessService);

  /** AppUserId 0 for a new one. */
  readonly user = input.required<IAppUser>();
  readonly users = input.required<IAppUser[]>();
  readonly templates = input.required<IAccessTemplate[]>();
  readonly staff = input.required<IStaff[]>();
  /** Your own account, or the last admin: stays an admin who can sign in. */
  readonly locked = input(false);
  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly value = signal<IAppUser>({ appUserId: 0, userName: '', name: '', staffId: null, isAdmin: false, pages: [], templateId: null, isActive: true });
  readonly password = signal('');
  readonly showPassword = signal(false);
  /** Name of a template to save as well, or null. */
  readonly newTemplate = signal<string | null>(null);
  readonly tried = signal(false);
  readonly busy = signal(false);

  readonly nameProblem = computed(() => userNameProblem(this.value().userName, this.users(), this.value().appUserId));
  readonly passwordWrong = computed(() => (!this.value().appUserId || !!this.password()) && this.password().length < 8);
  readonly templateProblem = computed(() => {
    const name = this.newTemplate()?.trim().toLowerCase();
    return this.value().isAdmin || name === undefined ? null : !name ? 'Enter a name for the template.'
      : this.templates().some(t => t.name.toLowerCase() === name) ? 'There is already a template with this name.' : null;
  });
  readonly isValid = computed(() => !!this.value().name.trim() && !this.nameProblem() && !this.passwordWrong() && !this.templateProblem()
    && (this.value().isAdmin || this.value().pages.length > 0));
  /** Ticks were changed after the template was picked. */
  readonly changed = computed(() => {
    const template = this.templates().find(t => t.templateId === this.value().templateId);
    return !!template && [...template.pages].sort().join() !== [...this.value().pages].sort().join();
  });

  constructor() {
    effect(() => {
      const user = this.user();
      untracked(() => {
        this.value.set({ ...user });
        this.password.set('');
        this.showPassword.set(false);
        this.newTemplate.set(null);
        this.tried.set(false);
      });
    }, { allowSignalWrites: true });
  }

  set(change: Partial<IAppUser>): void {
    this.value.update(value => ({ ...value, ...change }));
  }

  chooseStaff(staffId: number): void {
    const person = this.staff().find(s => s.staffId === staffId);
    this.set({ staffId: person?.staffId ?? null, ...(person && { name: person.name }) });
  }

  pick(template: IAccessTemplate): void {
    this.set({ templateId: template.templateId, pages: [...template.pages] });
  }

  save(): void {
    this.tried.set(true);
    if (this.busy()) {
      return;
    }
    if (!this.isValid()) {
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const v = this.value();
    const templateName = v.isAdmin ? null : this.newTemplate()?.trim();
    // The template first, so that the user is known to be made with it.
    const templateId: Observable<number | null> = templateName
      ? this.service.saveTemplate({ TemplateId: 0, Name: templateName, Pages: v.pages, UpdateUsers: false }).pipe(map(t => t.templateId))
      : of(v.isAdmin ? null : v.templateId);
    this.busy.set(true);
    templateId.pipe(
      switchMap(id => this.service.saveUser({
        AppUserId: v.appUserId, UserName: v.userName.trim(), Name: v.name.trim(), StaffId: v.staffId, IsAdmin: v.isAdmin,
        Pages: v.isAdmin ? [] : v.pages, TemplateId: id, IsActive: v.isActive, Password: this.password() || null
      })),
      finalize(() => this.busy.set(false))
    ).subscribe({
      next: () => {
        this.toastr.success(`${v.name.trim()} saved`);
        this.saved.emit();
      },
      error: problem => this.toastr.error(problemText(problem, 'The user could not be saved')),
    });
  }
}
