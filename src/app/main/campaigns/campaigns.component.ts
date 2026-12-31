import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, forkJoin } from 'rxjs';
import { MemberList } from '../../../services/members/member-list';
import { toDay } from '../../../services/members/member-status';
import { audienceName, campaignTexts, canMessage, nextBirthdays, nextDay, toSaveCampaign } from '../../../services/messages/message-rules';
import { MessageService } from '../../../services/messages/message.service';
import { Audience, CampaignKind, ICampaign, IMessageSettings } from '../../dataModels/models/IMessage';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { CampaignFormComponent } from './campaign-form/campaign-form.component';
import { problemText } from '../../../services/server-problem';

type Part = CampaignKind | 'Birthday';

/** Offers, events, festivals and announcements for many members, and the next birthdays. */
@Component({
  selector: 'app-campaigns',
  standalone: true,
  imports: [CampaignFormComponent, DatePipe, RouterLink],
  providers: [MemberList],
  templateUrl: './campaigns.component.html',
  styleUrl: './campaigns.component.scss'
})
export class CampaignsComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly service = inject(MessageService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');

  readonly parts: { id: Part; name: string }[] = [
    { id: 'Offer', name: 'Offers' }, { id: 'Event', name: 'Events' }, { id: 'Festival', name: 'Festivals' },
    { id: 'Birthday', name: 'Birthdays' }, { id: 'Announcement', name: 'Announcements' }
  ];
  readonly today = toDay(new Date());
  readonly part = signal<Part>('Offer');
  readonly campaigns = signal<ICampaign[]>([]);
  readonly settings = signal<IMessageSettings | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly editing = signal<ICampaign | null>(null);
  readonly canMessage = canMessage;
  readonly audienceName = audienceName;

  /** The next one first, those that are over at the end. */
  readonly shown = computed(() => this.campaigns().filter(c => c.kind === this.part())
    .map(campaign => ({ campaign, next: nextDay(campaign, this.today) }))
    .sort((a, b) => (a.next ?? '9999').localeCompare(b.next ?? '9999') || b.campaign.sendOn.localeCompare(a.campaign.sendOn)));
  readonly birthdays = computed(() => nextBirthdays(this.list.members(), 30));
  readonly birthdayRule = computed(() => this.settings()?.rules.find(r => r.kind === 'Birthday'));

  ngOnInit(): void {
    this.list.load();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin([this.service.getCampaigns(), this.service.getSettings()]).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ([campaigns, settings]) => {
        this.campaigns.set(campaigns);
        this.settings.set(settings);
      },
      error: () => this.failed.set(true),
    });
  }

  show(part: Part): void {
    this.part.set(part);
    this.editing.set(null);
  }

  add(): void {
    const kind = this.part() as CampaignKind;
    // Offers and wishes are for everybody, events and news for those who train here now.
    const audiences: Audience[] = kind === 'Offer' || kind === 'Festival' ? ['Active members', 'Inactive members'] : ['Active members'];
    this.edit({ campaignId: 0, kind, title: '', text: campaignTexts[kind], channel: this.settings()?.channel ?? 'WhatsApp', audiences, sendOn: this.today, yearly: false, isOn: true });
  }

  edit(campaign: ICampaign): void {
    this.editing.set(campaign);
    setTimeout(() => this.formBox()?.nativeElement.querySelector<HTMLElement>('input')?.focus());
  }

  saved(): void {
    this.editing.set(null);
    this.load();
  }

  turn(campaign: ICampaign, isOn: boolean): void {
    this.busy.set(true);
    this.service.saveCampaign(toSaveCampaign({ ...campaign, isOn })).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => this.campaigns.update(list => list.map(c => c.campaignId === campaign.campaignId ? { ...c, isOn } : c)),
      error: problem => {
        this.toastr.error(problemText(problem, 'It could not be saved'));
        this.load();
      },
    });
  }

  remove(campaign: ICampaign): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete "${campaign.title}"? Messages that were not sent yet are taken back.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.deleteCampaign(campaign.campaignId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${campaign.title} deleted`);
          this.saved();
        },
        error: problem => this.toastr.error(problemText(problem, 'It could not be deleted')),
      });
    });
  }
}
