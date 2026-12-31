import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { SendMessageComponent } from '../../app/main/messages/send-message/send-message.component';
import { EventMessageKind, IMessage } from '../../app/dataModels/models/IMessage';
import { toDay } from '../members/member-status';
import { MessageService } from './message.service';
import { problemText } from '../server-problem';

/** After a registration, renewal or payment: offers the message with the receipt, or says that it was sent. */
@Injectable({ providedIn: 'root' })
export class MessageOffer {
  private readonly service = inject(MessageService);
  private readonly dialog = inject(MatDialog);
  private readonly toastr = inject(ToastrService);

  show(kind: EventMessageKind, isFor: (message: IMessage) => boolean): void {
    this.service.getMessages().subscribe({
      next: messages => {
        const today = toDay(new Date());
        const message = messages.filter(m => m.kind === kind && m.day === today && isFor(m))
          .sort((a, b) => b.messageId - a.messageId)[0];
        if (message?.status === 'To send') {
          this.dialog.open(SendMessageComponent, { data: message });
        } else if (message?.status === 'Sent') {
          this.toastr.success(`Receipt sent to ${message.memberName} by ${message.channel === 'WhatsApp' ? 'WhatsApp' : 'text message'}`);
        } else if (message?.status === 'Failed') {
          this.toastr.error(`The receipt could not be delivered to ${message.memberName}`);
        }
      },
      error: problem => this.toastr.error(problemText(problem, 'Saved, but the message could not be prepared')),
    });
  }
}
