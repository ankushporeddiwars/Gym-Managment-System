import { Component, computed, effect, ElementRef, inject, OnInit, signal, untracked, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize, map } from 'rxjs';
import { progressMessage, seriesOf, signed } from '../../../../services/measurements/body-progress';
import { MeasurementList } from '../../../../services/measurements/measurement-list';
import { MeasurementService } from '../../../../services/measurements/measurement.service';
import { MemberList } from '../../../../services/members/member-list';
import { IMeasurement, measures } from '../../../dataModels/models/IMeasurement';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { MeasurementFormComponent } from '../measurement-form/measurement-form.component';
import { ProgressChartComponent } from '../progress-chart/progress-chart.component';
import { problemText } from '../../../../services/server-problem';

/** The measurements of one member: the newest numbers, a chart of the chosen one, and all of them in a table. */
@Component({
  selector: 'app-member-progress',
  standalone: true,
  imports: [DatePipe, RouterLink, MeasurementFormComponent, ProgressChartComponent],
  providers: [MeasurementList, MemberList],
  templateUrl: './member-progress.component.html',
  styleUrl: './member-progress.component.scss'
})
export class MemberProgressComponent implements OnInit {
  readonly list = inject(MeasurementList);
  readonly members = inject(MemberList);
  private readonly service = inject(MeasurementService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly formBox = viewChild<ElementRef<HTMLElement>>('formBox');

  readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => Number(params.get('userId')))), { initialValue: 0 });
  readonly member = computed(() => this.members.members().find(m => m.userId === this.id()));
  readonly series = computed(() => seriesOf(this.list.measurements(), this.member()?.height ?? 0));
  private readonly chosenKey = signal('weight');
  readonly chosen = computed(() => this.series().find(s => s.key === this.chosenKey()) ?? this.series()[0]);
  readonly link = computed(() => this.series().length ? progressMessage(this.member()!, this.series()) : null);

  readonly signed = signed;
  /** Only the columns with a number in them. */
  readonly columns = computed(() => measures.filter(m => this.series().some(s => s.key === m.key)));
  readonly newestFirst = computed(() => [...this.list.measurements()].reverse());

  /** What the form shows: a measurement to change, "new", or nothing. */
  readonly editing = signal<IMeasurement | 'new' | null>(null);
  readonly edited = computed(() => {
    const editing = this.editing();
    return editing === 'new' ? null : editing;
  });
  readonly busy = signal(false);

  constructor() {
    // Another member in the same page: start again.
    effect(() => {
      const id = this.id();
      untracked(() => {
        this.editing.set(null);
        this.list.measurements.set([]);
        this.list.load(id);
      });
    }, { allowSignalWrites: true });
  }

  ngOnInit(): void {
    this.members.load();
  }

  load(): void {
    this.list.load(this.id());
    this.members.load();
  }

  choose(key: string): void {
    this.chosenKey.set(key);
  }

  show(measurement: IMeasurement | 'new'): void {
    // Closed first, so the form starts again with the other measurement.
    this.editing.set(null);
    setTimeout(() => {
      this.editing.set(measurement);
      setTimeout(() => {
        this.formBox()?.nativeElement.scrollIntoView?.({ block: 'start' });
        this.formBox()?.nativeElement.querySelector<HTMLElement>('#weight')?.focus({ preventScroll: true });
      });
    });
  }

  saved(): void {
    this.editing.set(null);
    this.list.load(this.id());
  }

  remove(measurement: IMeasurement): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage =
      `Delete the measurement of ${measurement.date.split('-').reverse().join('/')} (${measurement.weight} kg)? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.remove(measurement.measurementId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Measurement deleted');
          this.saved();
        },
        error: problem => this.toastr.error(problemText(problem, 'The measurement could not be deleted')),
      });
    });
  }
}
