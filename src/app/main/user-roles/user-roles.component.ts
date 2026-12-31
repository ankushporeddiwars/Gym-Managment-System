import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { finalize, forkJoin, Observable } from 'rxjs';
import { AccessService } from '../../../services/access/access.service';
import { isLastAdmin, pagesText } from '../../../services/access/access-rules';
import { AppUserService } from '../../../services/access/app-user.service';
import { hasLeft } from '../../../services/staff/staff-plan';
import { StaffService } from '../../../services/staff/staff.service';
import { IAccessTemplate, IAppUser } from '../../dataModels/models/IAppUser';
import { IStaff } from '../../dataModels/models/IStaff';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { TemplateFormComponent } from './template-form/template-form.component';
import { UserFormComponent } from './user-form/user-form.component';
import { problemText } from '../../../services/server-problem';

/** Who can sign in, what they see, and the templates to create the next user. Only for admins. */
@Component({
  selector: 'app-user-roles',
  standalone: true,
  imports: [UserFormComponent, TemplateFormComponent],
  templateUrl: './user-roles.component.html',
  styleUrl: './user-roles.component.scss'
})
export class UserRolesComponent implements OnInit {
  private readonly service = inject(AppUserService);
  private readonly staffService = inject(StaffService);
  private readonly access = inject(AccessService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');

  readonly part = signal<'Users' | 'Templates'>('Users');
  readonly users = signal<IAppUser[]>([]);
  readonly templates = signal<IAccessTemplate[]>([]);
  readonly staff = signal<IStaff[]>([]);
  readonly employed = computed(() => this.staff().filter(s => !hasLeft(s, new Date())));
  readonly loaded = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly editingUser = signal<IAppUser | null>(null);
  readonly editingTemplate = signal<IAccessTemplate | null>(null);
  readonly pagesText = pagesText;

  readonly rows = computed(() => [...this.users()].sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin) || a.name.localeCompare(b.name)).map(user => {
    const person = this.staff().find(s => s.staffId === user.staffId);
    return {
      user,
      isMe: user.userName.toLowerCase() === this.access.me()?.userName.toLowerCase(),
      /** Left the gym, but can still sign in. */
      hasLeft: user.isActive && !!person && hasLeft(person, new Date()),
      template: this.templates().find(t => t.templateId === user.templateId)?.name,
    };
  }));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    forkJoin([this.service.getUsers(), this.service.getTemplates(), this.staffService.getStaff()]).subscribe({
      next: ([users, templates, staff]) => {
        this.users.set(users);
        this.templates.set(templates);
        this.staff.set(staff);
        this.loaded.set(true);
      },
      error: () => this.failed.set(true),
    });
  }

  show(part: 'Users' | 'Templates'): void {
    this.part.set(part);
    this.close();
  }

  close(): void {
    this.editingUser.set(null);
    this.editingTemplate.set(null);
  }

  saved(): void {
    this.close();
    this.load();
  }

  addUser(template?: IAccessTemplate): void {
    this.part.set('Users');
    this.editingTemplate.set(null);
    this.editUser({
      appUserId: 0, userName: '', name: '', staffId: null, isAdmin: false, pages: [...template?.pages ?? []], templateId: template?.templateId ?? null, isActive: true
    });
  }

  editUser(user: IAppUser): void {
    this.editingUser.set(user);
    this.goToForm();
  }

  editTemplate(template: IAccessTemplate): void {
    this.editingTemplate.set(template);
    this.goToForm();
  }

  /** Your own account and the last admin cannot be switched off, deleted or limited. */
  isLocked(user: IAppUser): boolean {
    return user.isAdmin && (isLastAdmin(this.users(), user) || user.userName.toLowerCase() === this.access.me()?.userName.toLowerCase());
  }

  turn(user: IAppUser): void {
    this.run(this.service.saveUser({
      AppUserId: user.appUserId, UserName: user.userName, Name: user.name, StaffId: user.staffId, IsAdmin: user.isAdmin, Pages: user.pages,
      TemplateId: user.templateId, IsActive: !user.isActive, Password: null
    }), `${user.name} ${user.isActive ? 'can no longer sign in' : 'can sign in again'}`);
  }

  removeUser(user: IAppUser): void {
    this.ask(`Delete the login of ${user.name}? To block it only for some time, use "Switch off". This cannot be undone.`,
      () => this.run(this.service.deleteUser(user.appUserId), `The login of ${user.name} is deleted`));
  }

  removeTemplate(template: IAccessTemplate): void {
    this.ask(`Delete the template "${template.name}"? Users made with it keep their pages.`,
      () => this.run(this.service.deleteTemplate(template.templateId), `${template.name} deleted`));
  }

  private goToForm(): void {
    setTimeout(() => {
      const box = this.formBox()?.nativeElement;
      box?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      box?.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
    });
  }

  private ask(question: string, then: () => void): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = question;
    ref.afterClosed().subscribe(confirmed => confirmed && then());
  }

  private run(change: Observable<any>, message: string): void {
    this.busy.set(true);
    change.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(message);
        this.saved();
      },
      error: problem => this.toastr.error(problemText(problem, 'The change could not be saved')),
    });
  }
}
