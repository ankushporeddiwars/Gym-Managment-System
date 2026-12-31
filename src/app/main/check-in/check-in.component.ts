import { afterNextRender, Component, computed, ElementRef, inject, Injector, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { checkInAdvice, stayed, toTime } from '../../../services/attendance/attendance-figures';
import { AttendanceService } from '../../../services/attendance/attendance.service';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, toDay } from '../../../services/members/member-status';
import { IUsers } from '../../dataModels/models/IUser';
import { IVisit } from '../../dataModels/models/IVisit';
import { MemberPickerComponent } from '../shared/member-picker/member-picker.component';
import { MemberSummaryComponent } from '../shared/member-summary/member-summary.component';
import { problemText } from '../../../services/server-problem';

/**
 * The front desk: find a member, see if they may train, check them in and out.
 * A scanner that types the member ID and presses Enter works too.
 */
@Component({
  selector: 'app-check-in',
  standalone: true,
  imports: [DatePipe, RouterLink, MemberPickerComponent, MemberSummaryComponent],
  providers: [MemberList],
  templateUrl: './check-in.component.html',
  styleUrl: './check-in.component.scss'
})
export class CheckInComponent implements OnInit {
  readonly list = inject(MemberList);
  private readonly service = inject(AttendanceService);
  private readonly toastr = inject(ToastrService);
  private readonly injector = inject(Injector);
  private readonly picker = viewChild(MemberPickerComponent);
  private readonly decision = viewChild<ElementRef<HTMLElement>>('decision');

  readonly stayed = stayed;

  // Today's visits, the latest first
  readonly visits = signal<IVisit[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly inside = computed(() => this.visits().filter(v => !v.checkOut));
  readonly onlyInside = signal(true);
  readonly shown = computed(() => this.onlyInside() ? this.inside() : this.visits());
  /** The day shown. The page may stay open at the front desk after midnight. */
  private day = '';

  // The member at the desk
  readonly member = signal<IUsers | null>(null);
  readonly advice = computed(() => this.member() && checkInAdvice(this.member()!));
  readonly currentVisit = computed(() => this.inside().find(v => v.userId === this.member()?.userId));
  readonly earlierVisit = computed(() => this.visits().find(v => v.userId === this.member()?.userId && v.checkOut));
  readonly busy = signal(false);

  ngOnInit(): void {
    this.list.load();
    this.loadVisits();
    afterNextRender(() => this.picker()?.focus(), { injector: this.injector });
  }

  loadVisits(): void {
    const today = toDay(new Date());
    this.day = today;
    this.loading.set(true);
    this.failed.set(false);
    this.service.getVisits(today, today).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: visits => this.visits.set(visits.filter(v => dayOf(v.checkIn) === today)
        .sort((a, b) => b.checkIn.localeCompare(a.checkIn))),
      error: () => this.failed.set(true),
    });
  }

  choose(member: IUsers): void {
    if (this.day !== toDay(new Date())) {
      this.loadVisits();
    }
    this.member.set(member);
    // Without a button that Enter may press, the next scan can start at once.
    afterNextRender(() => {
      const button = this.decision()?.nativeElement;
      button ? button.focus() : this.picker()?.focus();
    }, { injector: this.injector });
  }

  /** Ready for the next member. */
  clear(): void {
    this.member.set(null);
    this.picker()?.reset();
  }

  checkIn(): void {
    const member = this.member();
    if (!member || this.busy() || this.currentVisit()) {
      return;
    }
    this.busy.set(true);
    this.service.checkIn({ UserId: member.userId, CheckIn: toTime(new Date()) })
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${member.firstName} ${member.lastName} is checked in`);
          this.clear();
          this.loadVisits();
        },
        error: problem => this.toastr.error(problemText(problem, 'The check-in could not be saved')),
      });
  }

  checkOut(visit: IVisit): void {
    if (this.busy()) {
      return;
    }
    const time = toTime(new Date());
    this.busy.set(true);
    this.service.checkOut(visit.visitId, time).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.visits.update(list => list.map(v => v.visitId === visit.visitId ? { ...v, checkOut: time } : v));
        this.toastr.success(`${visit.memberName} is checked out`);
        if (this.member()?.userId === visit.userId) {
          this.clear();
        }
      },
      error: problem => this.toastr.error(problemText(problem, 'The check-out could not be saved')),
    });
  }

  /** The wrong member was checked in. */
  undo(visit: IVisit): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.service.remove(visit.visitId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.visits.update(list => list.filter(v => v.visitId !== visit.visitId));
        this.toastr.success(`The check-in of ${visit.memberName} is removed`);
      },
      error: problem => this.toastr.error(problemText(problem, 'The check-in could not be removed')),
    });
  }
}
