import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { ClientProblems, clientProblems, newPassword, suggestCode } from '../../../services/seller/client-rules';
import { SellerService } from '../../../services/seller/seller.service';
import { IClient } from '../../dataModels/models/IClient';
import { problemText } from '../../../services/server-problem';

/** Adds a gym with its code and first admin, or changes the details of a client. */
@Component({
  selector: 'app-client-form',
  standalone: true,
  templateUrl: './client-form.component.html',
  styles: `
    .password { display: flex; gap: 0.4rem; }
    .password input { flex: 1; min-width: 0; }
    small { display: block; margin-top: 0.25rem; color: var(--gym-muted); overflow-wrap: anywhere; }
  `
})
export class ClientFormComponent {
  private readonly service = inject(SellerService);
  private readonly toastr = inject(ToastrService);

  /** Without a code for a new one. */
  readonly client = input.required<IClient>();
  readonly taken = input.required<string[]>();
  /** The new password, if there is one: it cannot be shown again later. */
  readonly saved = output<{ client: IClient; password: string }>();
  readonly closed = output<void>();

  readonly value = signal<IClient | null>(null);
  readonly password = signal('');
  readonly tried = signal(false);
  readonly busy = signal(false);
  readonly site = computed(() => location.origin);
  readonly isNew = computed(() => !this.client().code);
  readonly problems = computed(() => this.value() ? clientProblems(this.value()!, this.password(), this.isNew(), this.taken()) : {});
  readonly shown = computed<ClientProblems>(() => this.tried() ? this.problems() : {});
  /** The code follows the name until it is typed. */
  private codeTyped = false;

  constructor() {
    effect(() => {
      const client = this.client();
      untracked(() => {
        this.value.set({ ...client });
        this.password.set(client.code ? '' : newPassword());
        this.tried.set(false);
        this.codeTyped = false;
      });
    }, { allowSignalWrites: true });
  }

  set(change: Partial<IClient>): void {
    this.value.update(value => value && { ...value, ...change });
  }

  setName(name: string): void {
    this.set({ name, ...(this.isNew() && !this.codeTyped && { code: suggestCode(name, this.taken()) }) });
  }

  setCode(code: string): void {
    this.codeTyped = !!code;
    this.set({ code: code.toLowerCase() });
  }

  suggestPassword(): void {
    this.password.set(newPassword());
  }

  save(): void {
    this.tried.set(true);
    if (this.busy()) {
      return;
    }
    if (Object.keys(this.problems()).length) {
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const v = this.value()!;
    const client: IClient = {
      ...v, name: v.name.trim(), city: v.city.trim(), contactName: v.contactName.trim(), phone: v.phone.trim(), email: v.email.trim(),
      adminUserName: v.adminUserName.trim(), note: v.note.trim()
    };
    const password = this.password();
    const body = {
      Code: client.code, Name: client.name, City: client.city, ContactName: client.contactName, Phone: client.phone, Email: client.email,
      AdminUserName: client.adminUserName, PaidUntil: client.paidUntil, Note: client.note, IsActive: client.isActive, AdminPassword: password || null
    };
    this.busy.set(true);
    (this.isNew() ? this.service.addClient(body) : this.service.updateClient(body)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`${client.name} saved`);
        this.saved.emit({ client, password });
      },
      error: problem => this.toastr.error(problemText(problem, 'The client could not be saved')),
    });
  }
}
