import { Component, computed, input, signal } from '@angular/core';
import { IUsers } from '../../../dataModels/models/IUser';
import { countByStatus, withStatus } from '../../../../services/dashboard/member-figures';
import { drawings, membersPerDrawing } from '../../../../services/dashboard/scale';
import { MemberStatus } from '../../../../services/members/member-status';

interface LockerGroup {
  title: string;
  statuses: MemberStatus[];
}

/** The three racks of lockers. Colours are in the stylesheet, by the class name of the status. */
const lockerGroups: LockerGroup[] = [
  { title: 'can train today', statuses: ['Active', 'Expiring soon'] },
  { title: 'paused or yet to start', statuses: ['Frozen', 'Not started'] },
  { title: 'inactive', statuses: ['Expired', 'Cancelled'] },
];
const mostLockers = 60;

/** Every member as a locker in the colour of their status. */
@Component({
  selector: 'app-locker-room',
  standalone: true,
  templateUrl: './locker-room.component.html',
  styleUrl: './locker-room.component.scss'
})
export class LockerRoomComponent {
  readonly members = input.required<IUsers[]>();
  private readonly counts = computed(() => countByStatus(this.members()));
  /** Members one locker stands for: 1 in a small gym, more in a large one. */
  readonly perLocker = computed(() => membersPerDrawing(this.members().length, mostLockers));
  readonly lockers = computed(() => lockerGroups.map(group => {
    const statuses = group.statuses.map(name => {
      const count = this.counts()[name];
      return { name, count, style: name.toLowerCase().replace(' ', '-'), doors: drawings(count, this.perLocker()) };
    });
    return {
      title: group.title, statuses,
      count: statuses.reduce((sum, status) => sum + status.count, 0),
      doors: statuses.reduce((sum, status) => sum + status.doors.length, 0),
    };
  }));
  /** The status whose lockers are lit up. */
  readonly picked = signal<MemberStatus | null>(null);
  readonly pickedMembers = computed(() => this.picked() ? withStatus(this.members(), [this.picked()!]) : []);

  pick(status: MemberStatus): void {
    this.picked.update(picked => picked === status ? null : status);
  }
}
