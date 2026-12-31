import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { MemberList } from '../../../services/members/member-list';
import { matchesText } from '../../../services/members/member-status';
import { dayName, ruleInfos, ruleKinds, toSaveSettings, unknownWords } from '../../../services/messages/message-rules';
import { MessageService } from '../../../services/messages/message.service';
import { problemText } from '../../../services/server-problem';
import { channels, IMessageRule, IMessageSettings, RuleKind, SendMode } from '../../dataModels/models/IMessage';
import { IUsers } from '../../dataModels/models/IUser';
import { MessageTextComponent } from '../messages/message-text/message-text.component';

/** Which messages go out by themselves, when, with which words, and who agreed to get them. */
@Component({
  selector: 'app-reminders',
  standalone: true,
  imports: [MessageTextComponent],
  providers: [MemberList],
  templateUrl: './reminders.component.html',
  styleUrl: './reminders.component.scss'
})
export class RemindersComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly service = inject(MessageService);
  private readonly toastr = inject(ToastrService);

  readonly infos = ruleInfos;
  readonly dayName = dayName;
  readonly channels = channels;
  readonly modes: { id: SendMode; name: string; detail: string; isReady: boolean }[] = [
    { id: 'By hand', name: 'By hand, free', detail: 'The messages are prepared every day. You press send on your own phone or in WhatsApp.', isReady: true },
    { id: 'Automatic', name: 'Automatic, not available yet', detail: 'They will go out by themselves. This needs a WhatsApp Business or SMS account, which charges for each message.', isReady: false }
  ];

  readonly settings = signal<IMessageSettings | null>(null);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly rules = computed(() => ruleKinds.flatMap(kind => this.settings()?.rules.filter(r => r.kind === kind) ?? []));

  /** The message whose words are changed now. */
  readonly editing = signal<RuleKind | null>(null);
  readonly text = signal('');

  readonly search = signal('');
  readonly agreed = computed(() => this.list.members().filter(m => m.messagesOk).length);
  /** Without a search, only those who did not agree. */
  readonly people = computed(() => this.list.members().filter(m => this.search().trim() ? matchesText(m, this.search().trim()) : !m.messagesOk));

  ngOnInit(): void {
    this.load();
    this.list.load();
  }

  load(): void {
    this.failed.set(false);
    this.service.getSettings().subscribe({
      next: settings => this.settings.set(settings),
      error: () => this.failed.set(true),
    });
  }

  save(change: Partial<IMessageSettings>, done?: () => void): void {
    const before = this.settings()!;
    const settings = { ...before, ...change };
    this.settings.set(settings);
    this.busy.set(true);
    this.service.saveSettings(toSaveSettings(settings)).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success('Saved');
        done?.();
      },
      error: problem => {
        this.settings.set(before);
        this.toastr.error(problemText(problem, 'The change could not be saved'));
      },
    });
  }

  change(rule: IMessageRule, change: Partial<IMessageRule>, done?: () => void): void {
    this.save({ rules: this.settings()!.rules.map(r => r.kind === rule.kind ? { ...r, ...change } : r) }, done);
  }

  /** The last day cannot be taken away. To stop a message it is switched off. */
  toggleDay(rule: IMessageRule, day: number, box: HTMLInputElement): void {
    const days = rule.days.includes(day) ? rule.days.filter(d => d !== day) : [...rule.days, day].sort((a, b) => a - b);
    if (days.length) {
      this.change(rule, { days });
    } else {
      box.checked = true;
      this.toastr.info('Keep at least one day, or switch the message off');
    }
  }

  edit(rule: IMessageRule): void {
    this.editing.set(rule.kind);
    this.text.set(rule.text);
  }

  canSave(rule: IMessageRule): boolean {
    return !!this.text().trim() && !unknownWords(this.text(), this.infos[rule.kind].words).length;
  }

  saveText(rule: IMessageRule): void {
    this.change(rule, { text: this.text().trim() }, () => this.editing.set(null));
  }

  agree(member: IUsers, box: HTMLInputElement): void {
    const agreed = box.checked;
    this.busy.set(true);
    this.service.setConsent(member.userId, agreed).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(`${member.firstName} ${member.lastName} ${agreed ? 'gets messages' : 'gets no more messages'}`);
        this.list.load();
      },
      error: problem => {
        box.checked = !agreed;
        this.toastr.error(problemText(problem, 'The change could not be saved'));
      },
    });
  }
}
