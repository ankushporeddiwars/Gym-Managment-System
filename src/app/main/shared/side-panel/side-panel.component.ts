import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { gymSettings } from '../../../../config/gym-settings';
import { menuItems } from '../../../../config/menu-items';
import { MenuModel } from '../../../dataModels/common/common';
import { IconComponent } from '../icon/icon.component';
import { MenuListItemComponent } from '../menu-list-item/menu-list-item.component';

/** The page of the menu that belongs to an address: "/main/renewal/3" is a page of "/main/renewal". */
export function menuPageOf(url: string): MenuModel | undefined {
  const path = url.split(/[?#]/)[0] + '/';
  return menuItems.flatMap(item => item.children ?? [item]).find(page => page.route && path.startsWith(page.route + '/'));
}

/** The left menu. As a rail it shows only icons, and opens by itself under the pointer or the keyboard. */
@Component({
  selector: 'app-side-panel',
  standalone: true,
  imports: [RouterLink, IconComponent, MenuListItemComponent],
  templateUrl: './side-panel.component.html',
  styleUrl: './side-panel.component.scss',
  host: {
    '[class.rail]': 'rail() && !peek()',
    '[class.floating]': 'rail() && peek()',
    '(mouseenter)': 'peek.set(true)',
    '(mouseleave)': 'peek.set(false)',
    '(focusin)': 'onFocus($event)',
    '(focusout)': 'onBlur($event)',
  }
})
export class SidePanelComponent {
  readonly rail = input(false);

  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('box');

  readonly gym = gymSettings;
  readonly menu = menuItems;
  /** The pointer or the keyboard is in the panel. */
  readonly peek = signal(false);
  /** Group of the open page. */
  readonly here = signal<number | null>(null);
  /** The one group that is unfolded. */
  readonly unfolded = signal<number | null>(null);

  readonly search = signal('');
  readonly found = computed(() => {
    const text = this.search().trim().toLowerCase();
    return !text ? [] : this.menu.flatMap(item => (item.children ?? [item]).map(page => ({ page, group: item })))
      .filter(({ page, group }) => `${page.displayName} ${group.displayName}`.toLowerCase().includes(text));
  });

  constructor() {
    this.follow();
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.follow());
  }

  toggle(item: MenuModel): void {
    this.unfolded.update(id => id === item.menuId ? null : item.menuId);
  }

  focusSearch(): void {
    this.peek.set(true);
    this.searchBox().nativeElement.focus();
  }

  openFirst(): void {
    const first = this.found()[0];
    if (first) {
      this.router.navigateByUrl(first.page.route!);
    }
  }

  // A click also moves the focus, but then the panel should close when the pointer leaves.
  onFocus(event: FocusEvent): void {
    if ((event.target as HTMLElement).matches(':focus-visible')) {
      this.peek.set(true);
    }
  }

  onBlur(event: FocusEvent): void {
    const host = this.host.nativeElement;
    if (!host.contains(event.relatedTarget as Node | null) && !host.matches(':hover')) {
      this.peek.set(false);
    }
  }

  /** Unfolds the group of the page that was opened. */
  private follow(): void {
    const page = menuPageOf(this.router.url);
    const group = this.menu.find(item => page && item.children?.includes(page));
    this.here.set(group?.menuId ?? null);
    this.unfolded.set(group?.menuId ?? null);
    this.search.set('');
  }
}
