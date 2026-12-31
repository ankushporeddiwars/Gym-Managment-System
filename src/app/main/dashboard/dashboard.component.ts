import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  activeStatuses, countByPackage, countByTimeAway, expiringWithin, inactiveStatuses, withStatus
} from '../../../services/dashboard/member-figures';
import { MemberList } from '../../../services/members/member-list';
import { dayOf, expiringDays, memberStatus, statusBadge, toDay } from '../../../services/members/member-status';
import { countDays, fromDay } from '../../../services/members/membership-dates';
import { PaymentList } from '../../../services/payment/payment-list';
import { drawings, membersPerDrawing } from '../../../services/dashboard/scale';
import { whatsAppLink } from '../../../services/members/whatsapp';
import { gymSettings } from '../../../config/gym-settings';
import { IUsers } from '../../dataModels/models/IUser';
import { IconComponent } from '../shared/icon/icon.component';
import { CollectionPanelComponent } from './collection-panel/collection-panel.component';
import { LockerRoomComponent } from './locker-room/locker-room.component';

const mostPlates = 6;
const shortList = 5;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe, NgTemplateOutlet, CollectionPanelComponent, LockerRoomComponent, IconComponent],
  providers: [MemberList, PaymentList],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  readonly list = inject(MemberList);
  readonly paymentList = inject(PaymentList);
  private readonly now = new Date();
  readonly today = toDay(this.now);

  // Members
  readonly active = computed(() => withStatus(this.list.members(), activeStatuses));
  readonly inactive = computed(() => withStatus(this.list.members(), inactiveStatuses)
    .sort((a, b) => dayOf(b.endDate).localeCompare(dayOf(a.endDate))));
  readonly activeByPackage = computed(() => countByPackage(this.active(), this.list.packages()));
  readonly inactiveByTime = computed(() => countByTimeAway(this.inactive()));
  readonly perPackagePlate = computed(() => membersPerDrawing(this.largest(this.activeByPackage()), mostPlates));
  readonly perTimePlate = computed(() => membersPerDrawing(this.largest(this.inactiveByTime()), mostPlates));
  readonly plates = drawings;

  readonly expiringDays = expiringDays;
  readonly expiringChoices = [7, 15, 30];
  readonly within = signal(expiringDays);
  readonly expiring = computed(() => expiringWithin(this.list.members(), this.within()));
  readonly expiringSoon = computed(() => expiringWithin(this.list.members(), expiringDays).length);
  readonly owing = computed(() => this.list.members().filter(m => (m.remainingAmount ?? 0) > 0)
    .sort((a, b) => (dayOf(a.remaingAmtPayDate) || '9999').localeCompare(dayOf(b.remaingAmtPayDate) || '9999')));
  readonly pending = computed(() => this.owing().reduce((sum, m) => sum + m.remainingAmount, 0));

  // Lists show the first few members until "Show all" is pressed.
  readonly open = signal<Record<string, boolean>>({});
  readonly shortList = shortList;
  readonly dayOf = dayOf;
  readonly memberStatus = memberStatus;
  readonly badge = statusBadge;
  readonly daysLeft = (day: string) => countDays(this.now, fromDay(day)) - 1;
  readonly inDays = (days: number) => days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

  ngOnInit(): void {
    this.list.load();
    this.paymentList.load();
  }

  renewalMessage(member: IUsers): string {
    return whatsAppLink(member, `Hi ${member.firstName}, your membership at ${gymSettings.name} ends on ${shownDay(member.endDate)}. Would you like to renew it?`);
  }

  returnMessage(member: IUsers): string {
    return whatsAppLink(member, `Hi ${member.firstName}, we miss you at ${gymSettings.name}! Would you like to come back and train with us?`);
  }

  feesMessage(member: IUsers): string {
    return whatsAppLink(member, `Hi ${member.firstName}, ₹${member.remainingAmount.toLocaleString('en-IN')} of your fees at ${gymSettings.name} is still pending.`);
  }

  /** Shows a list further down the page and moves the keyboard focus there. */
  goTo(list: HTMLElement): void {
    list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    list.focus({ preventScroll: true });
  }

  visible<T>(name: string, rows: T[]): T[] {
    return this.open()[name] ? rows : rows.slice(0, shortList);
  }

  toggle(name: string): void {
    this.open.update(open => ({ ...open, [name]: !open[name] }));
  }

  largest(items: { value: number }[]): number {
    return Math.max(1, ...items.map(item => item.value));
  }
}

/** "2026-12-31" → "31/12/2026" */
const shownDay = (day: string): string => dayOf(day).split('-').reverse().join('/');
