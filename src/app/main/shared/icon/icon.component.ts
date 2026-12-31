import { Component, input } from '@angular/core';

/** Line drawings on a 24 by 24 grid. */
export const icons = {
  dashboard: 'M4 4h6v8H4z M14 4h6v4h-6z M14 12h6v8h-6z M4 16h6v4H4z',
  members: 'M9 4a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7z M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18.5 14.3a5 5 0 0 1 3 4.7v1',
  enquiries: 'M4 4h16v12H9l-5 4z M8 8.5h8 M8 12h5',
  attendance: 'M4 5h16v15H4z M4 10h16 M8 3v4 M16 3v4 M9 15l2 2l4-4',
  classes: 'M2 12h2 M20 12h2 M5 9v6 M8 6v12 M16 6v12 M19 9v6 M8 12h8',
  billing: 'M5 3h14v18l-3-2l-2 2l-2-2l-2 2l-2-2l-3 2z M9 8h6 M9 12h6',
  staff: 'M12 3a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7z M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M12 14v4',
  store: 'M5 8h14l1 12H4z M9 8V6.5a3 3 0 0 1 6 0V8',
  equipment: 'M8.8 10L9.5 4h5l.7 6 M12 9a6 6 0 1 1 0 12a6 6 0 0 1 0-12z',
  communication: 'M4 10v4h3l9 4V6l-9 4z M19 9.5a4 4 0 0 1 0 5 M8 14.5V19h2.5',
  reports: 'M6 17v-5 M12 17V6 M18 17V9 M3 21h18',
  master: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5l8-4.5 M12 12v9',
  settings: 'M4 7h9 M19 7h1 M4 17h1 M11 17h9 M16 4.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z M8 14.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z',
  user: 'M12 4a4 4 0 1 1 0 8a4 4 0 0 1 0-8z M5 20.5V20a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v.5',
  menu: 'M4 6h16 M4 12h16 M4 18h11',
  search: 'M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14z M16.2 16.2L21 21',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clock: 'M12 3a9 9 0 1 1 0 18a9 9 0 0 1 0-18z M12 7.5V12l3 2',
  down: 'M6 9l6 6l6-6',
  message: 'M4 20l1.2-3.8A8 8 0 1 1 8.2 19z M8.5 12h.01 M12 12h.01 M15.5 12h.01',
};
export type IconName = keyof typeof icons;

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons[name()]" /></svg>`,
  styles: `
    :host { display: inline-flex; flex: none; }
    svg { width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  `
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly icons = icons;
}
