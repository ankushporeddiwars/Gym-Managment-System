import { Component } from '@angular/core';
import { ComingSoonComponent } from '../shared/coming-soon/coming-soon.component';

@Component({
  selector: 'app-trainerdetails',
  standalone: true,
  imports: [ComingSoonComponent],
  templateUrl: './trainerdetails.component.html',
  styleUrl: './trainerdetails.component.scss'
})
export class TrainerdetailsComponent {

}
