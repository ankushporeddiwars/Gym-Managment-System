import { TestBed } from '@angular/core/testing';
import { themes } from '../../config/themes';
import { savedTheme, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  beforeEach(() => localStorage.removeItem(savedTheme));
  afterEach(() => {
    localStorage.removeItem(savedTheme);
    root.removeAttribute('data-theme');
  });

  it('starts with the first theme and ignores a saved name that no longer exists', () => {
    localStorage.setItem(savedTheme, 'gone');
    expect(TestBed.inject(ThemeService).current()).toBe('blue');
    expect(root.getAttribute('data-theme')).toBe('blue');
  });

  it('remembers the choice', () => {
    TestBed.inject(ThemeService).choose('slate');
    expect(root.getAttribute('data-theme')).toBe('slate');
    TestBed.resetTestingModule();
    root.removeAttribute('data-theme');
    expect(TestBed.inject(ThemeService).current()).toBe('slate');
    expect(root.getAttribute('data-theme')).toBe('slate');
  });

  // 4.5 is the contrast that normal text needs to be readable.
  for (const theme of themes) {
    it(`has its own readable colors: ${theme.name}`, () => {
      root.setAttribute('data-theme', theme.id);
      const style = getComputedStyle(root);
      const color = (name: string) => style.getPropertyValue(`--gym-${name}`).trim();
      expect(contrast('#ffffff', color('main'))).toBeGreaterThan(4.5);
      expect(contrast('#ffffff', color('action'))).toBeGreaterThan(4.5);
      expect(contrast(color('ink'), color('accent'))).toBeGreaterThan(4.5);
      expect(contrast(color('ink'), color('page'))).toBeGreaterThan(4.5);
      expect(contrast(color('muted'), color('page'))).toBeGreaterThan(4.5);
      if (theme.id !== 'blue') {
        expect(color('main')).not.toBe('#1a3ec4');
      }
    });
  }
});

function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
