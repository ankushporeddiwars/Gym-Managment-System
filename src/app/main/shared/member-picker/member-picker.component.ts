import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, output, signal, viewChild } from '@angular/core';
import { initialsOf, matchesText, memberStatus, statusBadge } from '../../../../services/members/member-status';
import { IUsers } from '../../../dataModels/models/IUser';

/** Finds one member by ID, phone or name. Enter takes the one with exactly this ID or phone, or the only one found. */
@Component({
  selector: 'app-member-picker',
  standalone: true,
  templateUrl: './member-picker.component.html',
  styleUrl: './member-picker.component.scss'
})
export class MemberPickerComponent {
  readonly members = input.required<IUsers[]>();
  readonly label = input.required<string>();
  readonly loading = input(false);
  /** The day for which the status of the members is shown. */
  readonly on = input(new Date());
  readonly chosen = output<IUsers>();

  private readonly injector = inject(Injector);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');

  readonly initialsOf = initialsOf;
  readonly statusOf = (member: IUsers) => memberStatus(member, this.on());
  readonly badge = statusBadge;

  readonly search = signal('');
  /** After Enter, when more than one member was found. */
  readonly hint = signal('');
  readonly hits = computed(() => {
    const text = this.search().trim();
    return text ? this.members().filter(m => matchesText(m, text))
      .sort((a, b) => Number(isExactly(b, text)) - Number(isExactly(a, text))) : [];
  });

  type(text: string): void {
    this.search.set(text);
    this.hint.set('');
  }

  pick(): void {
    const hits = this.hits();
    const exact = hits.filter(m => isExactly(m, this.search().trim()));
    const found = exact.length === 1 ? exact[0] : hits.length === 1 ? hits[0] : null;
    if (found) {
      this.choose(found);
    } else if (hits.length) {
      this.hint.set('Choose the right member below.');
    }
  }

  choose(member: IUsers): void {
    this.type('');
    this.chosen.emit(member);
  }

  /** Empty and ready for the next member. */
  reset(): void {
    this.type('');
    this.focus();
  }

  focus(): void {
    afterNextRender(() => this.box().nativeElement.focus(), { injector: this.injector });
  }
}

const isExactly = (member: IUsers, text: string): boolean =>
  String(member.userId) === text || String(member.contactNumber) === text;
