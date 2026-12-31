import { Component, inject } from '@angular/core';
import { themes } from '../../../config/themes';
import { AccessService } from '../../../services/access/access.service';
import { ThemeService } from '../../../services/theme/theme.service';

import { MenuSettingsComponent } from './menu-settings/menu-settings.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [MenuSettingsComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent {
  readonly theme = inject(ThemeService);
  readonly themes = themes;
  readonly me = inject(AccessService).me;
}
