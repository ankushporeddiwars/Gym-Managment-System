import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { ClassList } from '../../../services/classes/class-list';
import {
  bookingDays, bookingMessage, BookingProblem, bookingProblem, classesOf, endOf, placesOf, weekDayOf
} from '../../../services/classes/class-plan';
import { ClassService } from '../../../services/classes/class.service';
import { MemberList } from '../../../services/members/member-list';
import { toDay } from '../../../services/members/member-status';
import { addDays, fromDay } from '../../../services/members/membership-dates';
import { IClassBooking } from '../../dataModels/models/IGymClass';
import { IUsers } from '../../dataModels/models/IUser';
import { MemberPickerComponent } from '../shared/member-picker/member-picker.component';
import { problemText } from '../../../services/server-problem';

/** Books members into a class on one day, and shows who has a place and who waits. */
@Component({
  selector: 'app-class-bookings',
  standalone: true,
  imports: [DatePipe, RouterLink, MemberPickerComponent],
  providers: [ClassList, MemberList],
  templateUrl: './class-bookings.component.html',
  styleUrl: './class-bookings.component.scss'
})
export class ClassBookingsComponent implements OnInit {
  readonly list = inject(ClassList);
  readonly members = inject(MemberList);
  private readonly service = inject(ClassService);
  private readonly toastr = inject(ToastrService);
  private readonly picker = viewChild(MemberPickerComponent);

  readonly endOf = endOf;
  private readonly now = signal(new Date());

  // The day: one week at a time, up to the last day that can be booked
  readonly week = signal(0);
  readonly lastWeek = bookingDays / 7 - 1;
  readonly days = computed(() => Array.from({ length: 7 }, (_, i) => toDay(addDays(this.now(), this.week() * 7 + i))));
  readonly day = signal(toDay(new Date()));
  readonly date = computed(() => fromDay(this.day()));

  // The classes of that day
  readonly classes = computed(() => classesOf(this.list.classes(), weekDayOf(this.date())).map(c => ({
    ...c, ...placesOf(this.list.bookings(), c, this.day()),
    over: `${this.day()} ${endOf(c)}` <= `${toDay(this.now())} ${this.now().toTimeString().slice(0, 5)}`
  })));
  private readonly chosenId = signal<number | null>(null);
  /** The chosen class, or the first one that is not over. */
  readonly chosen = computed(() => this.classes().find(c => c.classId === this.chosenId())
    ?? this.classes().find(c => !c.over) ?? this.classes()[0]);

  /** Why the member just chosen cannot simply be booked. */
  readonly refused = signal<{ member: IUsers; problem: BookingProblem } | null>(null);
  readonly busy = signal(false);

  ngOnInit(): void {
    this.list.load();
    this.members.load();
  }

  move(weeks: number): void {
    this.week.update(w => w + weeks);
    this.chooseDay(this.days()[0]);
  }

  chooseDay(day: string): void {
    this.now.set(new Date());
    this.day.set(day);
    this.chosenId.set(null);
    this.refused.set(null);
  }

  chooseClass(classId: number): void {
    this.now.set(new Date());
    this.chosenId.set(classId);
    this.refused.set(null);
  }

  /** Books the member, or shows what is in the way. */
  choose(member: IUsers): void {
    const problem = bookingProblem(member, this.chosen(), this.day(), this.list.classes(), this.list.bookings());
    this.refused.set(problem && { member, problem });
    if (!problem) {
      this.book(member);
    }
  }

  book(member: IUsers): void {
    const chosen = this.chosen();
    if (this.busy() || !chosen || chosen.over) {
      return;
    }
    this.busy.set(true);
    this.service.book({ ClassId: chosen.classId, Date: this.day(), UserId: member.userId })
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(chosen.booked.length < chosen.capacity
            ? `${member.firstName} has a place in ${chosen.name}` : `${member.firstName} is on the waiting list of ${chosen.name}`);
          this.chosenId.set(chosen.classId);
          this.refused.set(null);
          this.picker()?.reset();
          this.list.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The booking could not be saved')),
      });
  }

  cancel(booking: IClassBooking): void {
    if (this.busy()) {
      return;
    }
    const chosen = this.chosen();
    const next = chosen.booked.includes(booking) ? chosen.waiting[0] : undefined;
    this.busy.set(true);
    this.service.cancelBooking(booking.bookingId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.list.bookings.update(all => all.filter(b => b.bookingId !== booking.bookingId));
        this.toastr.success(`The booking of ${booking.memberName} is cancelled${next ? `. ${next.memberName} now has the place` : ''}`);
      },
      error: problem => this.toastr.error(problemText(problem, 'The booking could not be cancelled')),
    });
  }

  message(booking: IClassBooking, waiting: boolean): string | null {
    const member = this.members.members().find(m => m.userId === booking.userId);
    return member ? bookingMessage(member, this.chosen(), this.day(), waiting) : null;
  }
}
