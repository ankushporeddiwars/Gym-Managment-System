import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { finalize, Observable } from 'rxjs';
import { ClassList } from '../../../services/classes/class-list';
import { changeEffects, classesOf, endOf, endsTomorrow, findClash, weekDayOf, weekDays } from '../../../services/classes/class-plan';
import { ClassService } from '../../../services/classes/class.service';
import { IGymClass } from '../../dataModels/models/IGymClass';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../services/server-problem';

const empty = { name: '', trainer: '', room: '', days: [] as number[], start: '', minutes: 60, capacity: null as number | null };

/** The weekly timetable. A class is held on the same days and at the same time every week. */
@Component({
  selector: 'app-class-schedule',
  standalone: true,
  imports: [ReactiveFormsModule],
  providers: [ClassList],
  templateUrl: './class-schedule.component.html',
  styleUrl: './class-schedule.component.scss'
})
export class ClassScheduleComponent implements OnInit {
  readonly list = inject(ClassList);
  private readonly service = inject(ClassService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly top = viewChild<ElementRef<HTMLElement>>('top');

  readonly weekDays = weekDays;
  readonly lengths = [30, 45, 60, 90];
  readonly endOf = endOf;
  readonly today = weekDayOf(new Date());

  readonly week = computed(() => weekDays.map((name, i) => ({ name, number: i + 1, classes: classesOf(this.list.classes(), i + 1) })));
  /** Names used before, offered while typing. */
  readonly names = computed(() => this.known('name'));
  readonly trainers = computed(() => this.known('trainer'));
  readonly rooms = computed(() => this.known('room'));

  /** The form is open: for a new class, or for the one being edited. */
  readonly open = signal(false);
  readonly editing = signal<IGymClass | null>(null);
  readonly busy = signal(false);
  readonly form = new FormGroup({
    name: new FormControl(empty.name, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    trainer: new FormControl(empty.trainer, { nonNullable: true }),
    room: new FormControl(empty.room, { nonNullable: true }),
    days: new FormControl(empty.days, { nonNullable: true, validators: Validators.required }),
    start: new FormControl(empty.start, { nonNullable: true, validators: Validators.required }),
    minutes: new FormControl(empty.minutes, { nonNullable: true }),
    capacity: new FormControl(empty.capacity, [Validators.required, Validators.min(1), Validators.max(500), Validators.pattern(/^\d+$/)]),
  }, { validators: () => this.rules() });

  ngOnInit(): void {
    this.list.load();
  }

  isWrong(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** A new class, on the day whose button was pressed. */
  add(day?: number): void {
    this.show(null, { ...empty, days: day ? [day] : [] });
  }

  edit(item: IGymClass): void {
    const { classId, ...value } = item;
    this.show(item, value);
  }

  close(): void {
    this.open.set(false);
    this.editing.set(null);
  }

  toggle(day: number): void {
    const control = this.form.controls.days;
    control.setValue(control.value.includes(day) ? control.value.filter(d => d !== day) : [...control.value, day].sort());
    control.markAsTouched();
  }

  save(): void {
    if (this.busy()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastr.error(this.form.errors?.['clash'] ?? 'Please correct the marked fields');
      return;
    }
    const before = this.editing();
    const after = this.planned();
    const effects = before ? changeEffects(before, after, this.list.bookings()) : [];
    const save = () => this.send(before ? this.service.update(toApi(after)) : this.service.add(toApi(after)), before ? 'Class changed' : 'Class added');
    effects.length ? this.ask(effects.join(' '), save) : save();
  }

  remove(): void {
    const item = this.editing()!;
    const bookings = this.list.bookings().filter(b => b.classId === item.classId).length;
    this.ask(`Delete ${item.name} on all its days? ${bookings ? `Bookings that will be removed: ${bookings}. ` : ''}This cannot be undone.`,
      () => this.send(this.service.remove(item.classId), 'Class deleted'));
  }

  private show(item: IGymClass | null, value: typeof empty): void {
    this.editing.set(item);
    this.form.reset(value);
    this.open.set(true);
    setTimeout(() => {
      this.top()?.nativeElement.scrollIntoView?.({ block: 'start' });
      this.top()?.nativeElement.querySelector('input')?.focus({ preventScroll: true });
    });
  }

  private ask(question: string, then: () => void): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = question;
    ref.afterClosed().subscribe(confirmed => confirmed && then());
  }

  private send(request: Observable<any>, done: string): void {
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.toastr.success(done);
        this.close();
        this.list.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'The class could not be saved')),
    });
  }

  private planned(): IGymClass {
    const value = this.form.getRawValue();
    return {
      ...value, classId: this.editing()?.classId ?? 0, capacity: Number(value.capacity),
      name: value.name.trim(), trainer: value.trainer.trim(), room: value.room.trim()
    };
  }

  /** Rules that compare fields with each other or with the other classes. */
  private rules(): ValidationErrors | null {
    if (!this.form?.controls.start.value) {
      return null;
    }
    const planned = this.planned();
    if (endsTomorrow(planned)) {
      return { late: true };
    }
    const clash = findClash(this.list.classes(), planned);
    return clash ? { clash } : null;
  }

  private known(field: 'name' | 'trainer' | 'room'): string[] {
    return Array.from(new Set(this.list.classes().map(c => c[field]).filter(Boolean))).sort();
  }
}

const toApi = (c: IGymClass) => ({
  ClassId: c.classId, Name: c.name, Trainer: c.trainer, Room: c.room, Days: c.days, Start: c.start, Minutes: c.minutes, Capacity: c.capacity
});
