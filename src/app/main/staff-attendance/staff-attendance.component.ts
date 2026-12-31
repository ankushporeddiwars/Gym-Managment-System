import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { LeaveList } from '../../../services/staff/leave-list';
import { StaffList } from '../../../services/staff/staff-list';
import { StaffDayComponent } from './staff-day/staff-day.component';
import { StaffLeaveComponent } from './staff-leave/staff-leave.component';
import { StaffMonthComponent } from './staff-month/staff-month.component';

type Part = 'Day' | 'Month' | 'Leave';

/** Who of the staff came, and who is on leave. */
@Component({
  selector: 'app-staff-attendance',
  standalone: true,
  imports: [StaffDayComponent, StaffMonthComponent, StaffLeaveComponent],
  providers: [StaffList, LeaveList],
  template: `
    <div class="headerTitle">Staff Attendance</div>
    @if (staff.failed() || leaves.failed()) {
    <p class="msg sheet">The staff could not be loaded.
      <button type="button" class="btn btn-primary btn-sm" (click)="load()">Try again</button>
    </p>
    } @else {
    <fieldset class="choices">
      <legend class="visually-hidden">Show</legend>
      @for (item of parts(); track item.part) {
      <label><input type="radio" name="part" [checked]="part() === item.part" (change)="part.set(item.part)"><span>{{ item.text }}</span></label>
      }
    </fieldset>
    @switch (part()) {
    @case ('Day') { <app-staff-day /> }
    @case ('Month') { <app-staff-month /> }
    @case ('Leave') { <app-staff-leave /> }
    }
    }
  `,
  styles: `.choices { margin-bottom: 1.2rem; }`
})
export class StaffAttendanceComponent implements OnInit {
  readonly staff = inject(StaffList);
  readonly leaves = inject(LeaveList);

  readonly part = signal<Part>('Day');
  private readonly open = computed(() => this.leaves.leaves().filter(l => l.status === 'Requested').length);
  readonly parts = computed(() => [
    { part: 'Day' as Part, text: 'One day' },
    { part: 'Month' as Part, text: 'Month' },
    { part: 'Leave' as Part, text: this.open() ? `Leave, ${this.open()} to decide` : 'Leave' },
  ]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.staff.load();
    this.leaves.load();
  }
}
