import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { AppUserService } from '../../../../services/access/app-user.service';
import { IAccessTemplate, IAppUser } from '../../../dataModels/models/IAppUser';
import { PagePickerComponent } from '../page-picker/page-picker.component';
import { problemText } from '../../../../services/server-problem';

/** Adds or changes a template. */
@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [PagePickerComponent],
  template: `
    <form class="sheet" (submit)="$event.preventDefault(); save()" novalidate>
      <h2>{{ template().templateId ? 'Edit ' + template().name : 'New template' }}</h2>
      <label for="templateName" class="matHeading">Name <strong>*</strong></label>
      <input #box id="templateName" class="form-control name" maxlength="40" autocomplete="off" placeholder="e.g. Front desk" [value]="name()" (input)="name.set(box.value)" />
      @if (tried() && problem()) { <div class="field-error">{{ problem() }}</div> }
      <div class="matHeading">Pages <strong>*</strong></div>
      @if (tried() && !pages().length) { <div class="field-error">Tick at least one page.</div> }
      <app-page-picker [(pages)]="pages" />
      @if (madeWith()) {
      <label class="check"><input #also type="checkbox" class="form-check-input" [checked]="updateUsers()" (change)="updateUsers.set(also.checked)" />
        Also give exactly these pages to the {{ madeWith() }} {{ madeWith() === 1 ? 'user' : 'users' }} made with this template</label>
      }
      <div class="form-actions">
        <button type="submit" class="btn btn-primary" [disabled]="busy()">Save template</button>
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancel</button>
      </div>
    </form>
  `,
  styles: `
    .name { max-width: 24rem; margin-bottom: 1rem; }
    .check { display: flex; gap: 0.6rem; align-items: center; margin-top: 1rem; cursor: pointer; }
    .check input { flex: none; margin: 0; }
  `
})
export class TemplateFormComponent {
  private readonly service = inject(AppUserService);
  private readonly toastr = inject(ToastrService);

  readonly template = input.required<IAccessTemplate>();
  readonly templates = input.required<IAccessTemplate[]>();
  readonly users = input.required<IAppUser[]>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly name = signal('');
  readonly pages = signal<string[]>([]);
  readonly updateUsers = signal(false);
  readonly tried = signal(false);
  readonly busy = signal(false);

  readonly madeWith = computed(() => this.template().templateId ? this.users().filter(u => !u.isAdmin && u.templateId === this.template().templateId).length : 0);
  readonly problem = computed(() => {
    const name = this.name().trim().toLowerCase();
    return !name ? 'Enter a name.'
      : this.templates().some(t => t.templateId !== this.template().templateId && t.name.toLowerCase() === name) ? 'There is already a template with this name.' : null;
  });

  constructor() {
    effect(() => {
      const template = this.template();
      untracked(() => {
        this.name.set(template.name);
        this.pages.set(template.pages);
        this.updateUsers.set(false);
        this.tried.set(false);
      });
    }, { allowSignalWrites: true });
  }

  save(): void {
    this.tried.set(true);
    if (this.busy()) {
      return;
    }
    if (this.problem() || !this.pages().length) {
      this.toastr.error('Please correct the marked fields');
      return;
    }
    this.busy.set(true);
    this.service.saveTemplate({ TemplateId: this.template().templateId, Name: this.name().trim(), Pages: this.pages(), UpdateUsers: this.updateUsers() })
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${this.name().trim()} saved`);
          this.saved.emit();
        },
        error: problem => this.toastr.error(problemText(problem, 'The template could not be saved')),
      });
  }
}
