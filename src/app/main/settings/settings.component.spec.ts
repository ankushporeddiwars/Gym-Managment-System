import { ComponentFixture, TestBed } from '@angular/core/testing';
import { themes } from '../../../config/themes';
import { AccessService } from '../../../services/access/access.service';
import { savedTheme } from '../../../services/theme/theme.service';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent', () => {
  let fixture: ComponentFixture<SettingsComponent>;
  let choices: HTMLInputElement[];

  beforeEach(() => {
    localStorage.removeItem(savedTheme);
    TestBed.configureTestingModule({ imports: [SettingsComponent], providers: [{ provide: AccessService, useValue: { me: () => null } }] });
    fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    choices = Array.from(fixture.nativeElement.querySelectorAll('input[type=radio]'));
  });

  afterEach(() => {
    localStorage.removeItem(savedTheme);
    document.documentElement.removeAttribute('data-theme');
  });

  it('offers every theme and marks the one in use', () => {
    expect(choices.map(choice => choice.value)).toEqual(themes.map(theme => theme.id));
    expect(choices.filter(choice => choice.checked).map(choice => choice.value)).toEqual(['blue']);
  });

  it('uses and saves a theme as soon as it is picked', () => {
    choices.find(choice => choice.value === 'emerald')!.click();
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-theme')).toBe('emerald');
    expect(localStorage.getItem(savedTheme)).toBe('emerald');
    expect(choices.filter(choice => choice.checked).map(choice => choice.value)).toEqual(['emerald']);
  });
});
