import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { finalize, Subscription } from 'rxjs';
import {
  AwayMember, awayMembers, busiestTime, missYouMessage, stayed, visitsPerDay, visitsPerMember
} from '../../../services/attendance/attendance-figures';
import { AttendanceService } from '../../../services/attendance/attendance.service';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, initialsOf, toDay } from '../../../services/members/member-status';
import { addDays } from '../../../services/members/membership-dates';
import { IVisit } from '../../dataModels/models/IVisit';
import { VisitChartComponent } from './visit-chart/visit-chart.component';

/** How far back the page looks for the last visit of a member. */
const lookBack = 60;

/** Who came in a month or on a day, and who stopped coming. */
@Component({
  selector: 'app-attendance-history',
  standalone: true,
  imports: [DatePipe, VisitChartComponent],
  providers: [MemberList],
  templateUrl: './attendance-history.component.html',
  styleUrl: './attendance-history.component.scss'
})
export class AttendanceHistoryComponent implements OnInit, OnDestroy {
  readonly list = inject(MemberList);
  private readonly service = inject(AttendanceService);
  private readonly now = new Date();

  readonly stayed = stayed;
  readonly initialsOf = initialsOf;
  readonly message = missYouMessage;

  // One month
  readonly month = signal(new Date(this.now.getFullYear(), this.now.getMonth(), 1));
  readonly isLatest = computed(() => toDay(this.month()).slice(0, 7) === toDay(this.now).slice(0, 7));
  readonly visits = signal<IVisit[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private request?: Subscription;

  readonly days = computed(() => visitsPerDay(this.visits(), this.month(), this.now));
  readonly members = computed(() => visitsPerMember(this.visits()));
  readonly totals = computed(() => {
    const open = this.days().filter(d => d.visits).length;
    return [
      { name: 'Visits', value: this.visits().length },
      { name: 'Members who came', value: this.members().length },
      { name: 'Visits a day', value: open ? Math.round(this.visits().length / open) : 0 },
      { name: 'Busiest time', value: busiestTime(this.visits()) },
    ];
  });

  // The table: the members of the month, or the visits of the chosen day
  readonly day = signal<string | null>(null);
  readonly search = signal('');
  readonly shownMembers = computed(() => this.members().filter(m => this.isFound(m.memberName)));
  readonly shownVisits = computed(() => this.visits()
    .filter(v => dayOf(v.checkIn) === this.day() && this.isFound(v.memberName))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn)));

  // Members who stopped coming
  readonly limits = [7, 14, 30];
  readonly limit = signal(7);
  private readonly recent = signal<IVisit[]>([]);
  readonly recentLoading = signal(false);
  readonly recentFailed = signal(false);
  readonly away = computed(() => awayMembers(this.list.members(), this.recent(), this.limit(), this.now));

  ngOnInit(): void {
    this.loadMonth();
    this.loadRecent();
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  move(months: number): void {
    this.month.update(m => new Date(m.getFullYear(), m.getMonth() + months, 1));
    this.day.set(null);
    this.loadMonth();
  }

  loadMonth(): void {
    const month = this.month();
    // A slow answer for the month before must not replace this one.
    this.request?.unsubscribe();
    this.visits.set([]);
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.service.getVisits(toDay(month), toDay(new Date(month.getFullYear(), month.getMonth() + 1, 0)))
      .subscribe({
        next: visits => {
          this.visits.set(visits);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  loadRecent(): void {
    this.list.load();
    this.recentLoading.set(true);
    this.recentFailed.set(false);
    this.service.getVisits(toDay(addDays(this.now, -lookBack)), toDay(this.now))
      .pipe(finalize(() => this.recentLoading.set(false))).subscribe({
        next: visits => this.recent.set(visits),
        error: () => this.recentFailed.set(true),
      });
  }

  lastVisit(row: AwayMember): string {
    if (row.last) {
      return dayOf(row.last).split('-').reverse().join('/');
    }
    return dayOf(row.member.startDate) < toDay(addDays(this.now, -lookBack)) ? `More than ${lookBack} days ago` : 'Never came';
  }

  private isFound(name: string): boolean {
    return this.search().trim().toLowerCase().split(/\s+/).every(word => name.toLowerCase().includes(word));
  }
}
