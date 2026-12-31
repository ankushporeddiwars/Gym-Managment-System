import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { weekDayOf, weekDays } from '../../../services/classes/class-plan';
import { toDay } from '../../../services/members/member-status';
import { StaffList } from '../../../services/staff/staff-list';
import { hasLeft, isOnShift, matchesStaff, shiftsOn, shiftText, staffInitials, weekHours } from '../../../services/staff/staff-plan';
import { staffRoles } from '../../dataModels/models/IStaff';

type Part = 'Staff' | 'Shifts' | 'Left';

/** Everybody who works in the gym, when they work, and who left. */
@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [DatePipe, RouterLink],
  providers: [StaffList],
  templateUrl: './staff.component.html',
  styles: `
    .tools .choices { margin: 0; }
    .tools select { width: auto; min-width: 11rem; }
    td > span:not(.badge) { display: block; white-space: nowrap; }
    .today { font-weight: 700; }
  `
})
export class StaffComponent implements OnInit {
  readonly list = inject(StaffList);
  private readonly now = new Date();

  readonly weekDays = weekDays;
  readonly weekDay = weekDayOf(this.now);
  readonly initials = staffInitials;
  readonly shiftsOn = shiftsOn;
  readonly shiftText = shiftText;
  readonly weekHours = weekHours;
  readonly isOnShift = (staff: Parameters<typeof isOnShift>[0]) => isOnShift(staff, this.now);
  readonly startsLater = (joinedOn: string) => joinedOn > toDay(this.now);

  readonly part = signal<Part>('Staff');
  private readonly present = computed(() => this.list.staff().filter(s => !hasLeft(s, this.now)));
  private readonly former = computed(() => this.list.staff().filter(s => hasLeft(s, this.now)));
  readonly parts = computed(() => [
    { part: 'Staff' as Part, text: `Staff ${this.present().length}` },
    { part: 'Shifts' as Part, text: 'Shifts of the week' },
    { part: 'Left' as Part, text: `Left ${this.former().length}` },
  ]);
  private readonly ofPart = computed(() => this.part() === 'Left' ? this.former() : this.present());

  readonly search = signal('');
  readonly role = signal('');
  readonly roles = computed(() => staffRoles.filter(role => this.list.staff().some(s => s.role === role)));
  readonly shown = computed(() => this.ofPart().filter(s => (!this.role() || s.role === this.role()) && matchesStaff(s, this.search())));

  ngOnInit(): void {
    this.list.load();
  }
}
