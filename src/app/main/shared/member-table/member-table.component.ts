import { AfterViewInit, Component, computed, effect, inject, input, viewChild, untracked } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { IPackage } from '../../../dataModels/models/IPackage';
import { IUsers } from '../../../dataModels/models/IUser';
import { dayOf, initialsOf, memberStatus, statusBadge } from '../../../../services/members/member-status';

/** The table of members used by All Users and Find Members. */
@Component({
  selector: 'app-member-table',
  standalone: true,
  imports: [MatTableModule, MatPaginatorModule, MatSortModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './member-table.component.html',
  styleUrl: './member-table.component.scss'
})
export class MemberTableComponent implements AfterViewInit {
  readonly members = input.required<IUsers[]>();
  readonly packages = input<IPackage[]>([]);
  /** Also show height, weight, gender, address, email and date of birth. */
  readonly allDetails = input(false);
  /** Also show a button that opens the details of the member. */
  readonly editable = input(false);
  readonly emptyText = input('No members found.');

  /** Text of the button in each row, and the page it opens for that member. */
  readonly action = input('Renew');
  readonly actionRoute = input('/main/renewal');

  readonly columns = computed(() => [
    'userId', 'name', 'contactNumber', 'package', 'startDate', 'endDate', 'status', 'remainingAmount',
    ...(this.allDetails() ? ['email', 'gender', 'dateOfBirth', 'height', 'weight', 'address'] : []),
    'city', 'actions',
  ]);
  readonly dataSource = new MatTableDataSource<IUsers>();
  readonly badge = statusBadge;
  readonly dayOf = dayOf;
  readonly initialsOf = initialsOf;
  readonly memberStatus = memberStatus;

  private readonly paginator = viewChild.required(MatPaginator);
  private readonly sort = viewChild.required(MatSort);
  private readonly packageNames = computed(() =>
    new Map(this.packages().map(p => [p.id, `${p.package} (${p.months})`])));
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      const members = this.members();
      // The rows are drawn at once. Links in them cannot be made while an effect is watching.
      untracked(() => this.dataSource.data = members);
    });
    this.dataSource.sortingDataAccessor = (member, column) => {
      const value = column === 'name' ? `${member.firstName} ${member.lastName}`
        : column === 'package' ? this.packageName(member)
          : column === 'status' ? memberStatus(member)
            : member[column as keyof IUsers] ?? '';
      return typeof value === 'string' ? value.toLowerCase() : Number(value);
    };
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator();
    this.dataSource.sort = this.sort();
  }

  packageName(member: IUsers): string {
    return this.packageNames().get(member.packageId!) ?? '–';
  }

  open(member: IUsers): void {
    this.router.navigate([this.actionRoute(), member.userId]);
  }
}
