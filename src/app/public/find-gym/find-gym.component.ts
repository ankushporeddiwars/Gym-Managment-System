import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, merge, of, Subject, switchMap } from 'rxjs';
import { placeOf } from '../../../services/gym/gym-page';
import { GymService } from '../../../services/gym/gym.service';
import { citiesOf, citySlug, shortText } from '../../../services/seo/seo-rules';
import { SeoService } from '../../../services/seo/seo.service';
import { IGymCard } from '../../dataModels/models/IGym';

/** The first page for everybody: find a gym by name or place. At /gyms/<city> it lists one city, so that people find "gyms in Pune" in Google. */
@Component({
  selector: 'app-find-gym',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './find-gym.component.html',
  styleUrl: './find-gym.component.scss'
})
export class FindGymComponent {
  private readonly service = inject(GymService);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute).snapshot;

  /** From the address: "navi-mumbai". Null on the first page. */
  readonly city = this.route.paramMap.get('city') && citySlug(this.route.paramMap.get('city')!);
  readonly search = signal(this.city ? this.city.replace(/-/g, ' ') : this.route.queryParamMap.get('q') ?? '');
  readonly gyms = signal<IGymCard[] | null>(null);
  readonly failed = signal(false);
  /** As the gyms write it. */
  readonly cityName = computed(() => this.city && (this.gyms()?.[0]?.city.trim() ?? this.search()));
  readonly cities = computed(() => this.city || this.search().trim() ? [] : citiesOf(this.gyms() ?? []));
  readonly placeOf = placeOf;
  private readonly typed = new Subject<string>();
  private readonly again = new Subject<string>();

  constructor() {
    merge(of(this.search()), this.again, this.typed.pipe(debounceTime(300), distinctUntilChanged())).pipe(
      switchMap(text => this.service.findGyms(text).pipe(map(gyms => ({ gyms })), catchError(() => of({ gyms: null })))),
      takeUntilDestroyed()
    ).subscribe(({ gyms }) => {
      // The search also finds the word in names and streets.
      this.gyms.set(this.city && gyms ? gyms.filter(gym => citySlug(gym.city) === this.city) : gyms);
      this.failed.set(!gyms);
      this.describe();
    });
  }

  /** For Google and link previews. */
  private describe(): void {
    const gyms = this.gyms();
    if (!gyms) {
      this.seo.fail(503, 'Please try again');
    } else if (!this.city) {
      this.seo.set({ title: 'Find your gym', description: 'Search gyms near you, see photos, features and prices, and send an enquiry.', path: '/' });
    } else if (gyms.length) {
      const city = this.cityName();
      this.seo.set({
        title: `Gyms in ${city}`, path: `/gyms/${encodeURIComponent(this.city)}`,
        description: shortText(`${gyms.length === 1 ? 'A gym' : `${gyms.length} gyms`} in ${city}: ${gyms.map(gym => gym.name).join(', ')}. See photos, features and prices, and send an enquiry.`)
      });
    } else {
      this.seo.fail(404, `No gyms in ${this.cityName()}`);
    }
  }

  type(text: string): void {
    this.search.set(text);
    this.typed.next(text.trim());
    // So that "back" from a gym shows the same results.
    this.router.navigate([], { queryParams: { q: text.trim() || null }, replaceUrl: true });
  }

  retry(): void {
    this.again.next(this.search().trim());
  }
}
