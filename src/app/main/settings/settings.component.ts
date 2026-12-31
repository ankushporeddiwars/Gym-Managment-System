import { Component, inject } from '@angular/core';
import { themes } from '../../../config/themes';
import { ThemeService } from '../../../services/theme/theme.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent {
  readonly theme = inject(ThemeService);
  readonly themes = themes;
}
