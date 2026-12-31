import { inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { IEnquiry } from '../../app/dataModels/models/IEnquiry';
import { IPackage } from '../../app/dataModels/models/IPackage';
import { PackageService } from '../package/package.service';
import { EnquiryService } from './enquiry.service';

/** Loads enquiries and packages for a page. Add it to the page's `providers`. */
@Injectable()
export class EnquiryList {
  private readonly enquiryService = inject(EnquiryService);
  private readonly packageService = inject(PackageService);

  readonly enquiries = signal<IEnquiry[]>([]);
  readonly packages = signal<IPackage[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      enquiries: this.enquiryService.getEnquiries(),
      // Without packages the list is still useful, only the package names are missing.
      packages: this.packageService.getPackages().pipe(catchError(() => of([] as IPackage[]))),
    }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ({ enquiries, packages }) => {
        this.packages.set(packages);
        this.enquiries.set(enquiries);
      },
      error: () => this.failed.set(true),
    });
  }

  /** What they are looking for: the package, the goal, or both. */
  interest(enquiry: IEnquiry): string {
    const asked = this.packages().find(p => p.id === enquiry.packageId);
    return [asked && `${asked.package} (${asked.months})`, enquiry.goal].filter(Boolean).join(', ');
  }
}
