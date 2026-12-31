import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { PackageServiceBase } from '../../../../../services/proxy-api/package-service.base';
import { PackageService } from '../../../../../services/package/package.service';
import { IPackage } from '../../../../dataModels/models/IPackage';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../../../services/server-problem';

@Component({
  selector: 'app-package',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe],
  providers: [
    { provide: PackageServiceBase, useClass: PackageService }
  ],
  templateUrl: './package.component.html',
  styleUrl: './package.component.scss'
})
export class PackageComponent implements OnInit {
  private readonly packageService = inject(PackageServiceBase);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);

  readonly packages = signal<IPackage[]>([]);
  readonly loading = signal(true);
  readonly loadFailed = signal(false);
  readonly busy = signal(false);
  readonly submitted = signal(false);
  /** The package being edited, or null when adding a new one. */
  readonly editing = signal<IPackage | null>(null);

  readonly form = new FormGroup({
    package: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] }),
    duration: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(60), Validators.pattern(/^\d+$/)]),
    fee: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    isActive: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.packageService.getPackages()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: list => this.packages.set(list),
        error: () => this.loadFailed.set(true),
      });
  }

  save(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.busy()) {
      return;
    }
    const value = this.form.getRawValue();
    const name = value.package.trim();
    const duration = Number(value.duration);
    const id = this.editing()?.id ?? 0;

    const duplicate = this.packages().some(p =>
      p.id !== id && p.duration === duration && p.package.trim().toLowerCase() === name.toLowerCase());
    if (duplicate) {
      this.toastr.error(`${name} for ${this.monthsText(duration)} already exists`);
      return;
    }

    this.send({
      id,
      package: name,
      duration,
      months: this.monthsText(duration),
      fee: Number(value.fee),
      isActive: value.isActive ? 1 : 0,
    }, id ? 'Package updated' : 'Package added', () => this.reset());
  }

  edit(item: IPackage): void {
    this.submitted.set(false);
    this.editing.set(item);
    this.form.setValue({ package: item.package, duration: item.duration, fee: item.fee, isActive: !!item.isActive });
  }

  toggleActive(item: IPackage): void {
    this.send({ ...item, isActive: item.isActive ? 0 : 1 },
      item.isActive ? 'Package deactivated' : 'Package activated',
      // Keep an open edit form in step, so saving it does not undo this.
      () => {
        if (this.editing()?.id === item.id) {
          this.form.controls.isActive.setValue(!item.isActive);
        }
      });
  }

  remove(item: IPackage): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete ${item.package} (${item.months})? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.packageService.deletePackage(item.id)
        .pipe(finalize(() => this.busy.set(false)))
        .subscribe({
          next: () => {
            this.toastr.success('Package deleted');
            if (this.editing()?.id === item.id) {
              this.reset();
            }
            this.load();
          },
          error: problem => this.toastr.error(problemText(problem, 'The package could not be deleted')),
        });
    });
  }

  reset(): void {
    this.submitted.set(false);
    this.editing.set(null);
    this.form.reset();
  }

  isWrong(field: 'package' | 'duration' | 'fee'): boolean {
    return this.submitted() && this.form.controls[field].invalid;
  }

  private send(item: IPackage, message: string, done: () => void): void {
    this.busy.set(true);
    this.packageService.savePackage(item)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.toastr.success(message);
          done();
          this.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The package could not be saved')),
      });
  }

  private monthsText(duration: number): string {
    return duration === 1 ? '1 Month' : `${duration} Months`;
  }
}
