import { inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { IClassBooking, IGymClass } from '../../app/dataModels/models/IGymClass';
import { toDay } from '../members/member-status';
import { addDays } from '../members/membership-dates';
import { bookingDays } from './class-plan';
import { ClassService } from './class.service';

/** Loads the classes and the bookings from today on. Add it to the page's `providers`. */
@Injectable()
export class ClassList {
  private readonly service = inject(ClassService);

  readonly classes = signal<IGymClass[]>([]);
  readonly bookings = signal<IClassBooking[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    const today = new Date();
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      classes: this.service.getClasses(),
      bookings: this.service.getBookings(toDay(today), toDay(addDays(today, bookingDays - 1))),
    }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ({ classes, bookings }) => {
        this.classes.set(classes);
        this.bookings.set(bookings);
      },
      error: () => this.failed.set(true),
    });
  }
}
