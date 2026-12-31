import { inject, Injectable, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { IDiet, IDietAssignment } from '../../app/dataModels/models/IDiet';
import { DietService } from './diet.service';

/** Loads the diet plans and who follows them. Add it to the page's `providers`. */
@Injectable()
export class DietList {
  private readonly service = inject(DietService);

  readonly diets = signal<IDiet[]>([]);
  readonly assignments = signal<IDietAssignment[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({ diets: this.service.getDiets(), assignments: this.service.getAssignments() })
      .pipe(finalize(() => this.loading.set(false))).subscribe({
        next: ({ diets, assignments }) => {
          this.diets.set([...diets].sort((a, b) => a.name.localeCompare(b.name)));
          this.assignments.set([...assignments].sort((a, b) => a.memberName.localeCompare(b.memberName)));
        },
        error: () => this.failed.set(true),
      });
  }
}
