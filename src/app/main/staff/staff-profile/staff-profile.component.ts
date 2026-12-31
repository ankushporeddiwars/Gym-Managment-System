import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { endOf, weekDays } from '../../../../services/classes/class-plan';
import { dayOf, toDay } from '../../../../services/members/member-status';
import { PtList } from '../../../../services/personal-training/pt-list';
import { StaffList } from '../../../../services/staff/staff-list';
import { hasLeft, isOnShift, shiftsOn, shiftText, staffInitials, weekHours } from '../../../../services/staff/staff-plan';
import { StaffService } from '../../../../services/staff/staff.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { StaffDocumentsComponent } from '../staff-documents/staff-documents.component';
import { problemText } from '../../../../services/server-problem';

/** Everything about one person who works in the gym. */
@Component({
  selector: 'app-staff-profile',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, StaffDocumentsComponent],
  providers: [StaffList, PtList],
  templateUrl: './staff-profile.component.html',
  styleUrl: './staff-profile.component.scss'
})
export class StaffProfileComponent implements OnInit {
  readonly list = inject(StaffList);
  private readonly training = inject(PtList);
  private readonly service = inject(StaffService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('staffId')))));

  readonly person = computed(() => this.list.staff().find(s => s.staffId === this.id()));
  readonly initials = computed(() => staffInitials(this.person()!.name));
  readonly left = computed(() => hasLeft(this.person()!));
  readonly onShift = computed(() => isOnShift(this.person()!));
  readonly hours = computed(() => weekHours(this.person()!));
  readonly week = computed(() => weekDays.map((name, i) => ({ name, shifts: shiftsOn(this.person()!, i + 1).map(shiftText) })));

  // Trainers are known by name in the class schedule and the training plans.
  private readonly isTheirs = (item: { trainer: string }) => item.trainer.trim().toLowerCase() === this.person()!.name.trim().toLowerCase();
  readonly classes = computed(() => this.training.classes().filter(this.isTheirs)
    .map(c => ({ ...c, when: `${c.days.map(d => weekDays[d - 1].slice(0, 3)).join(', ')}, ${c.start} – ${endOf(c)}` })));
  readonly members = computed(() => this.training.plans().filter(p => this.isTheirs(p) && dayOf(p.endDate) >= toDay(new Date())));
  readonly busy = signal(false);

  ngOnInit(): void {
    this.list.load();
    this.training.load();
  }

  remove(): void {
    const person = this.person()!;
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Delete ${person.name} and all their documents? This cannot be undone. If they only left the gym, press Edit and enter the last working day instead.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(person.staffId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success(`${person.name} was deleted`);
          this.router.navigate(['/main/staff']);
        },
        error: problem => this.toastr.error(problemText(problem, `${person.name} could not be deleted`)),
      });
    });
  }
}
