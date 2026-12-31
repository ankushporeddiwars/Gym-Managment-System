import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { campaignTexts, campaignWords, canMessage, inAudience, toSaveCampaign, unknownWords } from '../../../../services/messages/message-rules';
import { MessageService } from '../../../../services/messages/message.service';
import { Audience, audiences, channels, ICampaign } from '../../../dataModels/models/IMessage';
import { IUsers } from '../../../dataModels/models/IUser';
import { MessageTextComponent } from '../../messages/message-text/message-text.component';
import { problemText } from '../../../../services/server-problem';

/** Adds or changes an offer, event, festival or announcement. Only a title is needed, the rest is filled in. */
@Component({
  selector: 'app-campaign-form',
  standalone: true,
  imports: [MessageTextComponent],
  templateUrl: './campaign-form.component.html',
  styles: `fieldset { display: flex; flex-wrap: wrap; gap: 0.5rem 1.6rem; margin: 0; padding: 0; border: 0; } legend { float: none; width: 100%; margin: 0; } .check { display: flex; gap: 0.6rem; align-items: center; } .check input { flex: none; margin: 0; } .check { min-height: 2.2rem; cursor: pointer; }`
})
export class CampaignFormComponent {
  private readonly service = inject(MessageService);
  private readonly toastr = inject(ToastrService);

  /** CampaignId 0 for a new one. */
  readonly campaign = input.required<ICampaign>();
  readonly members = input.required<IUsers[]>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  readonly audiences = audiences;
  readonly channels = channels;
  readonly words = campaignWords;
  readonly today = toDay(new Date());
  readonly examples: Record<ICampaign['kind'], string> = {
    Offer: '20% off yearly plans', Event: 'the yoga morning on Sunday at 7', Festival: 'Diwali', Announcement: 'we open at 5 in the morning from Monday'
  };
  readonly busy = signal(false);
  readonly tried = signal(false);
  readonly value = signal<ICampaign>({ campaignId: 0, kind: 'Offer', title: '', text: campaignTexts.Offer, channel: 'WhatsApp', audiences: ['Active members'], sendOn: this.today, yearly: false, isOn: true });

  readonly reached = computed(() => inAudience(this.members(), this.value().audiences).filter(canMessage).length);
  readonly notAgreed = computed(() => inAudience(this.members(), this.value().audiences).length - this.reached());
  readonly dateWrong = computed(() => !this.value().sendOn || (!this.value().yearly && this.value().sendOn < this.today));
  readonly isValid = computed(() => !!this.value().title.trim() && !this.dateWrong() && !!this.value().audiences.length && !!this.value().text.trim() && !unknownWords(this.value().text, campaignWords).length);

  constructor() {
    effect(() => {
      const campaign = this.campaign();
      untracked(() => {
        this.value.set({ ...campaign });
        this.tried.set(false);
      });
    }, { allowSignalWrites: true });
  }

  set(change: Partial<ICampaign>): void {
    this.value.update(value => ({ ...value, ...change }));
  }

  count(audience: Audience): number {
    return inAudience(this.members(), [audience]).length;
  }

  choose(audience: Audience, isOn: boolean): void {
    this.set({ audiences: audiences.filter(a => a === audience ? isOn : this.value().audiences.includes(a)) });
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
    const value = this.value();
    this.busy.set(true);
    this.service.saveCampaign(toSaveCampaign({ ...value, title: value.title.trim(), text: value.text.trim(), isOn: true }))
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${value.title.trim()} saved`);
          this.saved.emit();
        },
        error: problem => this.toastr.error(problemText(problem, 'It could not be saved')),
      });
  }
}
