import { Component } from '@angular/core';
import { ComingSoonComponent } from '../shared/coming-soon/coming-soon.component';

@Component({
  selector: 'app-export-data',
  standalone: true,
  imports: [ComingSoonComponent],
  templateUrl: './export-data.component.html',
  styleUrl: './export-data.component.scss'
})
export class ExportDataComponent {

}
