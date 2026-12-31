import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MenuModel } from '../../../dataModels/common/common';
import { IconComponent } from '../icon/icon.component';

/** One line of the left menu: a link, or a group that unfolds. */
@Component({
  selector: 'app-menu-list-item',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './menu-list-item.component.html',
  styleUrl: './menu-list-item.component.scss'
})
export class MenuListItemComponent {
  readonly item = input.required<MenuModel>();
  readonly expanded = input(false);
  /** The open page is in this group. */
  readonly here = input(false);
  readonly toggled = output();
}
