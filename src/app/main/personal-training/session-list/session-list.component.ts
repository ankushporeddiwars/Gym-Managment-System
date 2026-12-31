import { Component, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, Observable } from 'rxjs';
import { endOf } from '../../../../services/classes/class-plan';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { sessionMessage, SessionRow } from '../../../../services/personal-training/pt-plan';
import { PtService } from '../../../../services/personal-training/pt.service';
import { IPtSession, SessionStatus } from '../../../dataModels/models/IPtPlan';
import { IUsers } from '../../../dataModels/models/IUser';
import { problemText } from '../../../../services/server-problem';

/** Training sessions with buttons to mark them as done or missed, or to cancel them. */
@Component({
  selector: 'app-session-list',
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <ul>
      @for (row of rows(); track row.session.sessionId) {
      <li>
        <div class="when" [class.late]="isLate(row.session)">
          <b>{{ dayOf(row.session.date) | date:'EEE, dd/MM/yyyy' }}</b><small>{{ row.session.start }} – {{ endOf(row.session) }}</small>
        </div>
        @if (showMember()) {
        <div class="who"><a [routerLink]="['/main/ptSessions', row.plan.planId]">{{ row.plan.memberName }}</a><small>with {{ row.plan.trainer }}</small></div>
        }
        <span class="badge {{ badge[row.session.status] }}">{{ isLate(row.session) ? 'Not marked yet' : row.session.status }}</span>
        <div class="buttons">
          @if (row.session.status !== 'Planned') {
          <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="mark(row.session, 'Planned')">Undo</button>
          } @else {
          @if (dayOf(row.session.date) <= today) {
          <button type="button" class="btn btn-primary btn-sm" [disabled]="busy()" (click)="mark(row.session, 'Done')">Done</button>
          <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="mark(row.session, 'Missed')">Missed</button>
          } @else if (message(row)) {
          <a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" [href]="message(row)">WhatsApp</a>
          }
          <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" (click)="cancel(row.session)">Cancel</button>
          }
        </div>
      </li>
      } @empty { <li>{{ emptyText() }}</li> }
    </ul>
  `,
  styles: `
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; padding: 0.8rem 0; }
    li + li { border-top: 1px solid var(--gym-line); }
    small { display: block; color: var(--gym-muted); font-size: 0.92rem; }
    .when { flex: 0 1 9.5rem; }
    .who { flex: 1 1 10rem; font-weight: 600; }
    .late b { color: var(--gym-red); }
    .buttons { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-left: auto; }
  `
})
export class SessionListComponent {
  readonly rows = input.required<SessionRow[]>();
  /** For the phone numbers. Without them there are no WhatsApp buttons. */
  readonly members = input<IUsers[]>([]);
  readonly showMember = input(false);
  readonly emptyText = input('No sessions yet.');
  /** A session was saved, so the plans have to be loaded again. */
  readonly changed = output<void>();

  private readonly service = inject(PtService);
  private readonly toastr = inject(ToastrService);

  readonly dayOf = dayOf;
  readonly endOf = endOf;
  readonly today = toDay(new Date());
  readonly busy = signal(false);
  readonly badge: Record<SessionStatus, string> = { Planned: 'text-bg-info', Done: 'text-bg-success', Missed: 'text-bg-danger' };

  /** Its day is over and nobody has said how it went. */
  isLate(session: IPtSession): boolean {
    return session.status === 'Planned' && dayOf(session.date) < this.today;
  }

  mark(session: IPtSession, status: SessionStatus): void {
    this.send(this.service.setStatus(session.sessionId, status),
      status === 'Planned' ? 'The session is planned again' : `The session is marked as ${status.toLowerCase()}`);
  }

  cancel(session: IPtSession): void {
    this.send(this.service.cancelSession(session.sessionId), 'The session is cancelled and can be planned again');
  }

  message(row: SessionRow): string | null {
    const member = this.members().find(m => m.userId === row.plan.userId);
    return member ? sessionMessage(member, row.plan, row.session) : null;
  }

  private send(request: Observable<any>, done: string): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(done);
        this.changed.emit();
      },
      error: problem => this.toastr.error(problemText(problem, 'The session could not be saved')),
    });
  }
}
