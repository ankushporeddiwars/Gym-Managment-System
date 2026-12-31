import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { cleanCode, mapLink, placeOf } from '../../../services/gym/gym-page';
import { GymService } from '../../../services/gym/gym.service';
import { gymBusiness, gymDescription, pictureLink } from '../../../services/seo/seo-rules';
import { SeoService } from '../../../services/seo/seo.service';
import { whatsAppLink } from '../../../services/members/whatsapp';
import { IPublicGym } from '../../dataModels/models/IGym';
import { IconComponent } from '../../main/shared/icon/icon.component';
import { GymEnquiryComponent } from '../gym-enquiry/gym-enquiry.component';
import { GymPhotosComponent } from '../gym-photos/gym-photos.component';

/** The public page of one gym. Everything on it comes from Settings, Gym Website. */
@Component({
  selector: 'app-gym-page',
  standalone: true,
  imports: [RouterLink, IconComponent, GymEnquiryComponent, GymPhotosComponent],
  templateUrl: './gym-page.component.html',
  styleUrl: './gym-page.component.scss',
  host: { '[attr.data-theme]': 'gym()?.theme' }
})
export class GymPageComponent {
  private readonly service = inject(GymService);
  private readonly seo = inject(SeoService);
  readonly gym = signal<IPublicGym | null>(null);
  readonly state = signal<'loading' | 'shown' | 'unknown' | 'failed'>('loading');
  /** Picked in the list of prices. */
  readonly packageId = signal<number | null>(null);

  readonly place = computed(() => this.gym() ? placeOf(this.gym()!) : '');
  readonly map = computed(() => mapLink(this.gym()!));
  readonly whatsApp = computed(() => {
    const phone = Number(this.gym()?.phone.replace(/\D/g, ''));
    return phone ? whatsAppLink({ contactNumber: phone }, `Hi ${this.gym()!.name}, I would like to know more about your gym.`) : null;
  });

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      switchMap(params => this.service.getPublicGym(cleanCode(params.get('code')!)).pipe(
        map(gym => ({ gym, state: gym ? 'shown' as const : 'unknown' as const })),
        catchError(() => of({ gym: null, state: 'failed' as const })))),
      takeUntilDestroyed()
    ).subscribe(({ gym, state }) => {
      this.gym.set(gym);
      this.state.set(state);
      this.describe(gym, state);
    });
  }

  /** For Google and link previews. */
  private describe(gym: IPublicGym | null, state: string): void {
    if (!gym) {
      this.seo.fail(state === 'unknown' ? 404 : 503, state === 'unknown' ? 'No gym here' : 'Please try again');
      return;
    }
    const title = [gym.name, gym.city].filter(Boolean).join(', ');
    // A hidden page stays out of Google.
    this.seo.set(!gym.isPublished ? { title } : {
      title, description: gymDescription(gym), path: `/gym/${gym.code}`, picture: pictureLink(gym.cover, this.seo.site), data: gymBusiness(gym, this.seo.site)
    });
  }

  goTo(section: HTMLElement): void {
    section.scrollIntoView({ behavior: 'smooth' });
  }

  choose(packageId: number, form: HTMLElement): void {
    this.packageId.set(packageId);
    this.goTo(form);
  }
}
