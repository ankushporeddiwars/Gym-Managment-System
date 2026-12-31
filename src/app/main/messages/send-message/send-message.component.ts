import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { messageLink } from '../../../../services/messages/message-rules';
import { MessageService } from '../../../../services/messages/message.service';
import { Channel, channels, IMessage } from '../../../dataModels/models/IMessage';
import { problemText } from '../../../../services/server-problem';

/** Shows a prepared message. One press opens it in WhatsApp. */
@Component({
  selector: 'app-send-message',
  standalone: true,
  template: `
    <div class="box">
      <h2>Send to {{ message.memberName }}?</h2>
      <p class="bubble">{{ message.text }}</p>
      <div class="form-actions">
        @for (way of ways; track way.channel) {
        <a class="btn" [class.btn-primary]="$first" [class.btn-secondary]="!$first" target="_blank" rel="noopener" [href]="way.link" (click)="sent(way.channel)">{{ way.channel }}</a>
        }
        <button type="button" class="btn btn-secondary" (click)="ref.close()">Not now</button>
      </div>
      <small>It opens with the text ready, and you press send there. "Not now" keeps the message in Messages.</small>
    </div>
  `,
  styles: `
    .box { max-width: 29rem; padding: 1.7rem; color: var(--gym-ink); font-family: var(--gym-font); }
    h2 { margin: 0 0 1rem; font: 700 1.35rem/1.2 var(--gym-font); }
    .bubble { margin: 0; padding: 0.9rem 1.1rem; border-radius: 1rem; background: var(--gym-tint); white-space: pre-line; overflow-wrap: anywhere; }
    small { display: block; margin-top: 0.8rem; color: var(--gym-muted); }
  `
})
export class SendMessageComponent {
  readonly message = inject<IMessage>(MAT_DIALOG_DATA);
  readonly ref = inject<MatDialogRef<SendMessageComponent>>(MatDialogRef);
  private readonly service = inject(MessageService);
  private readonly toastr = inject(ToastrService);
  /** The usual one first. */
  readonly ways = [...channels].sort((a, b) => Number(b === this.message.channel) - Number(a === this.message.channel))
    .map(channel => ({ channel, link: messageLink(this.message, channel) }));

  sent(channel: Channel): void {
    this.service.setStatus([this.message.messageId], 'Sent', channel).subscribe({
      error: problem => this.toastr.error(problemText(problem, 'The message could not be marked as sent')),
    });
    this.ref.close();
  }
}
