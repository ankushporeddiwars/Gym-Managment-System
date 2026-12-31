import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toDay } from '../../../services/members/member-status';
import { isOverdue, welcomeText } from '../../../services/seller/client-rules';
import { SeoService } from '../../../services/seo/seo.service';
import { SellerService } from '../../../services/seller/seller.service';
import { IClient } from '../../dataModels/models/IClient';
import { ConfirmDialogComponent } from '../../main/shared/confirm-dialog/confirm-dialog.component';
import { ClientFormComponent } from '../client-form/client-form.component';
import { problemText } from '../../../services/server-problem';

const filters = ['All', 'Active', 'Overdue', 'Switched off'] as const;
type Filter = typeof filters[number];

/** All gyms that bought the application. Only for the seller. */
@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [ClientFormComponent],
  templateUrl: './clients.component.html',
  styleUrl: './clients.component.scss'
})
export class ClientsComponent implements OnInit {
  private readonly service = inject(SellerService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');
  readonly today = toDay(new Date());

  readonly clients = signal<IClient[]>([]);
  readonly loaded = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly editing = signal<IClient | null>(null);
  /** What to send to a client with a new password. */
  readonly welcome = signal<string | null>(null);
  readonly search = signal('');
  readonly filter = signal<Filter>('All');
  readonly codes = computed(() => this.clients().map(c => c.code));

  private readonly matches: Record<Filter, (client: IClient) => boolean> = {
    'All': () => true, 'Active': c => c.isActive, 'Overdue': c => isOverdue(c, this.today), 'Switched off': c => !c.isActive
  };
  readonly filters = computed(() => filters.map(name => ({ name, count: this.clients().filter(this.matches[name]).length })));
  readonly shown = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/);
    return this.clients().filter(this.matches[this.filter()])
      .filter(c => words.every(word => `${c.name} ${c.code} ${c.city} ${c.contactName} ${c.phone}`.toLowerCase().includes(word)))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly isOverdue = (client: IClient) => isOverdue(client, this.today);
  readonly shownDay = (day: string) => day.split('-').reverse().join('/');

  constructor() {
    inject(SeoService).set({ title: 'Clients' });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.service.getClients().subscribe({
      next: clients => {
        this.clients.set(clients);
        this.loaded.set(true);
      },
      error: () => this.failed.set(true),
    });
  }

  add(): void {
    this.edit({
      code: '', name: '', city: '', contactName: '', phone: '', email: '', adminUserName: 'admin', paidUntil: null, note: '', isActive: true,
      createdOn: this.today, memberCount: 0
    });
  }

  edit(client: IClient): void {
    this.welcome.set(null);
    this.editing.set(client);
    this.goToTop();
  }

  saved({ client, password }: { client: IClient; password: string }): void {
    this.editing.set(null);
    this.welcome.set(password ? welcomeText(client, password, location.origin) : null);
    this.load();
    this.goToTop();
  }

  async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toastr.success('Copied');
    } catch {
      this.toastr.error('The text could not be copied. Select it and copy it yourself.');
    }
  }

  turn(client: IClient): void {
    if (!client.isActive) {
      this.setActive(client, true);
      return;
    }
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Switch off ${client.name}? Nobody of this gym can sign in and its page is hidden. The data stays, and you can switch it on again.`;
    ref.afterClosed().subscribe(confirmed => confirmed && this.setActive(client, false));
  }

  signOut(): void {
    this.service.logout();
    this.router.navigate(['/clients/login']);
  }

  private setActive(client: IClient, isActive: boolean): void {
    this.busy.set(true);
    this.service.updateClient({
      Code: client.code, Name: client.name, City: client.city, ContactName: client.contactName, Phone: client.phone, Email: client.email,
      AdminUserName: client.adminUserName, PaidUntil: client.paidUntil, Note: client.note, IsActive: isActive, AdminPassword: null
    }).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`${client.name} is switched ${isActive ? 'on' : 'off'}`);
        this.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'The change could not be saved')),
    });
  }

  private goToTop(): void {
    setTimeout(() => {
      const box = this.formBox()?.nativeElement;
      box?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      box?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
    });
  }
}
