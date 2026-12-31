import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EnquiryList } from '../../../services/enquiry/enquiry-list';
import { enquiryMessage, groupByDue, matchesEnquiry } from '../../../services/enquiry/enquiry-stage';
import { dayOf, initialsOf } from '../../../services/members/member-status';
import { IconComponent } from '../shared/icon/icon.component';

/** Whom to contact, and when. */
@Component({
  selector: 'app-follow-ups',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent],
  providers: [EnquiryList],
  templateUrl: './follow-ups.component.html',
  styleUrl: './follow-ups.component.scss'
})
export class FollowUpsComponent implements OnInit {
  readonly list = inject(EnquiryList);
  readonly dayOf = dayOf;
  readonly initialsOf = initialsOf;
  readonly message = enquiryMessage;

  /** Numbers at the top: of everybody, not only of those found by the search. */
  readonly totals = computed(() => groupByDue(this.list.enquiries()));
  readonly search = signal('');
  readonly groups = computed(() => groupByDue(this.search().trim()
    ? this.list.enquiries().filter(e => matchesEnquiry(e, this.search()))
    : this.list.enquiries()).filter(group => group.enquiries.length));

  ngOnInit(): void {
    this.list.load();
  }
}
