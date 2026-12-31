import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { isDue, measureEvery, progressRows, signed } from '../../../services/measurements/body-progress';
import { MeasurementList } from '../../../services/measurements/measurement-list';
import { MemberList } from '../../../services/members/member-list';
import { IUsers } from '../../dataModels/models/IUser';
import { MemberPickerComponent } from '../shared/member-picker/member-picker.component';

/** Finds a member to measure, and shows who was measured and whose turn it is. */
@Component({
  selector: 'app-body-progress',
  standalone: true,
  imports: [DatePipe, RouterLink, MemberPickerComponent],
  providers: [MeasurementList, MemberList],
  templateUrl: './body-progress.component.html',
})
export class BodyProgressComponent implements OnInit {
  readonly list = inject(MeasurementList);
  readonly members = inject(MemberList);
  private readonly router = inject(Router);

  readonly signed = signed;
  readonly measureEvery = measureEvery;
  readonly showDue = signal(false);
  readonly loading = computed(() => this.list.loading() || this.members.loading());
  private readonly rows = computed(() => progressRows(this.members.members(), this.list.measurements()));
  readonly measured = computed(() => this.rows().filter(row => row.latest));
  /** The one who waits longest on top. */
  readonly due = computed(() => this.rows().filter(row => isDue(row)).reverse());
  readonly shown = computed(() => this.showDue() ? this.due() : this.measured());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.list.load();
    this.members.load();
  }

  open(member: IUsers): void {
    this.router.navigate(['/main/bodyProgress', member.userId]);
  }
}
