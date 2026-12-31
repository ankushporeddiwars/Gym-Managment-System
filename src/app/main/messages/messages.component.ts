import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { MatDialog } from '@angular/material/dialog';
import { finalize, forkJoin } from 'rxjs';
import { toDay } from '../../../services/members/member-status';
import { isOpen, messageLink } from '../../../services/messages/message-rules';
import { MessageService } from '../../../services/messages/message.service';
import { isMockApiOn } from '../../interceptor/mock-api.interceptor';
import { IMessage, IMessageSettings, MessageStatus } from '../../dataModels/models/IMessage';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';

/** The messages that wait to be sent, and what was sent before. */
@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss'
})
export class MessagesComponent implements OnInit {
  private readonly service = inject(MessageService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly today = toDay(new Date());
  readonly isSample = isMockApiOn();
  readonly badge: Record<MessageStatus, string> = {
    'To send': 'text-bg-warning', 'Waiting': 'text-bg-info', 'Sent': 'text-bg-success', 'Skipped': 'text-bg-secondary', 'Failed': 'text-bg-danger'
  };
  readonly messages = signal<IMessage[]>([]);
  readonly settings = signal<IMessageSettings | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);

  readonly part = signal<'Open' | 'Done'>('Open');
  readonly kind = signal<string | null>(null);
  readonly search = signal('');

  private readonly newestFirst = computed(() => [...this.messages()].sort((a, b) =>
    (b.doneAt ?? b.day).localeCompare(a.doneAt ?? a.day) || b.messageId - a.messageId));
  readonly open = computed(() => this.newestFirst().filter(isOpen));
  readonly done = computed(() => this.newestFirst().filter(m => !isOpen(m)));
  readonly kinds = computed(() => [...new Set((this.part() === 'Open' ? this.open() : this.done()).map(m => m.kind))].sort());
  readonly shown = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/);
    // The last message of a kind may just have been sent. Then all are shown again.
    const kind = this.kinds().find(k => k === this.kind());
    return (this.part() === 'Open' ? this.open() : this.done()).filter(m => (!kind || m.kind === kind)
      && words.every(word => `${m.memberName} ${m.contactNumber}`.toLowerCase().includes(word)));
  });

  readonly link = (message: IMessage) => messageLink(message, message.channel);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin([this.service.getMessages(), this.service.getSettings()]).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ([messages, settings]) => {
        this.messages.set(messages);
        this.settings.set(settings);
      },
      error: () => this.failed.set(true),
    });
  }

  show(part: 'Open' | 'Done'): void {
    this.part.set(part);
    this.kind.set(null);
    this.search.set('');
  }

  mark(messages: IMessage[], status: MessageStatus): void {
    const ids = messages.map(m => m.messageId);
    this.busy.set(true);
    this.service.setStatus(ids, status).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => this.load(),
      error: () => this.toastr.error('The change could not be saved'),
    });
  }

  skipShown(): void {
    const messages = this.shown();
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Skip ${messages.length} messages? They are not sent.`;
    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.mark(messages, 'Skipped');
      }
    });
  }
}
