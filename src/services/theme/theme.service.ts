import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { ThemeId, themes } from '../../config/themes';

/** Where the choice is saved in this browser. src/index.html reads it too, before the first page is drawn. */
export const savedTheme = 'theme';

/** The color theme of the app. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly inBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly chosen = signal<ThemeId>(this.read());
  readonly current = this.chosen.asReadonly();

  constructor() {
    this.show(this.chosen());
  }

  choose(theme: ThemeId): void {
    this.chosen.set(theme);
    this.show(theme);
    localStorage.setItem(savedTheme, theme);
  }

  private show(theme: ThemeId): void {
    this.document.documentElement.setAttribute('data-theme', theme);
  }

  private read(): ThemeId {
    const saved = this.inBrowser ? localStorage.getItem(savedTheme) : null;
    return themes.find(theme => theme.id === saved)?.id ?? themes[0].id;
  }
}
