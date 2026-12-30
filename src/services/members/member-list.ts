import { inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { IUsers } from '../../app/dataModels/models/IUser';
import { IPackage } from '../../app/dataModels/models/IPackage';
import { AllUserService } from '../allUsers/all-user.service';
import { PackageService } from '../package/package.service';

/** Loads members and packages for a page. Add it to the page's `providers`. */
@Injectable()
export class MemberList {
  private readonly userService = inject(AllUserService);
  private readonly packageService = inject(PackageService);

  readonly members = signal<IUsers[]>([]);
  readonly packages = signal<IPackage[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      members: this.userService.getAllUserDetails(),
      // Without packages the list is still useful, only the package names are missing.
      packages: this.packageService.getPackages().pipe(catchError(() => of([] as IPackage[]))),
    }).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: ({ members, packages }) => {
        this.packages.set(packages);
        this.members.set(members);
      },
      error: () => this.failed.set(true),
    });
  }
}
