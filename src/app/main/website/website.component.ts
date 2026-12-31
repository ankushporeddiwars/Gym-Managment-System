import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { themes } from '../../../config/themes';
import { commonFeatures, gymProblems } from '../../../services/gym/gym-page';
import { GymService } from '../../../services/gym/gym.service';
import { IGymPhoto, IGymProfile } from '../../dataModels/models/IGym';
import { PictureFieldComponent } from './picture-field/picture-field.component';
import { problemText } from '../../../services/server-problem';

export const maxPhotos = 12;

const contacts = [
  { key: 'address', label: 'Address', type: 'text' }, { key: 'city', label: 'City', type: 'text' }, { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'email', label: 'Email', type: 'email' }, { key: 'instagram', label: 'Instagram link', type: 'url' }, { key: 'facebook', label: 'Facebook link', type: 'url' },
] as const;

/** Everything the public page of this gym shows. */
@Component({
  selector: 'app-website',
  standalone: true,
  imports: [PictureFieldComponent, RouterLink],
  templateUrl: './website.component.html',
  styleUrl: './website.component.scss'
})
export class WebsiteComponent implements OnInit {
  private readonly service = inject(GymService);
  private readonly toastr = inject(ToastrService);

  readonly themes = themes;
  readonly contacts = contacts;
  readonly maxPhotos = maxPhotos;
  readonly value = signal<IGymProfile | null>(null);
  readonly failed = signal(false);
  readonly tried = signal(false);
  readonly busy = signal(false);

  readonly changed = computed(() => JSON.stringify(this.value()) !== JSON.stringify(this.service.profile()));
  readonly problems = computed(() => this.value() ? gymProblems(this.value()!) : {});
  readonly shownProblems = computed<ReturnType<typeof gymProblems>>(() => this.tried() ? this.problems() : {});
  /** The usual ones and those the gym added. */
  readonly features = computed(() => [...new Set([...commonFeatures, ...this.value()?.features ?? []])]);
  readonly link = computed(() => `${location.origin}/gym/${this.value()?.code}`);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.service.load().subscribe(profile => {
      this.value.set(profile && structuredClone(profile));
      this.failed.set(!profile);
    });
  }

  set(change: Partial<IGymProfile>): void {
    this.value.update(value => value && { ...value, ...change });
  }

  setContact(key: typeof contacts[number]['key'], text: string): void {
    this.set({ [key]: text });
  }

  tick(feature: string, isOn: boolean): void {
    const chosen = this.value()!.features;
    this.set({ features: isOn ? [...chosen, feature] : chosen.filter(f => f !== feature) });
  }

  addFeature(field: HTMLInputElement): void {
    const name = field.value.trim();
    if (!name) {
      return;
    }
    const known = this.features().find(f => f.toLowerCase() === name.toLowerCase()) ?? name;
    if (!this.value()!.features.includes(known)) {
      this.tick(known, true);
    }
    field.value = '';
  }

  setHours(index: number, change: Partial<{ days: string; time: string }>): void {
    this.set({ hours: this.value()!.hours.map((row, i) => i === index ? { ...row, ...change } : row) });
  }

  addHours(): void {
    this.set({ hours: [...this.value()!.hours, { days: '', time: '' }] });
  }

  removeHours(index: number): void {
    this.set({ hours: this.value()!.hours.filter((_, i) => i !== index) });
  }

  addPhotos(urls: string[]): void {
    const photos = [...this.value()!.photos, ...urls.map(url => ({ url, caption: '' }))];
    if (photos.length > maxPhotos) {
      this.toastr.info(`Only the first ${maxPhotos} photos are kept`);
    }
    this.set({ photos: photos.slice(0, maxPhotos) });
  }

  setPhoto(index: number, change: Partial<IGymPhoto>): void {
    this.set({ photos: this.value()!.photos.map((photo, i) => i === index ? { ...photo, ...change } : photo) });
  }

  removePhoto(index: number): void {
    this.set({ photos: this.value()!.photos.filter((_, i) => i !== index) });
  }

  /** One place to the front. */
  moveUp(index: number): void {
    const photos = [...this.value()!.photos];
    [photos[index - 1], photos[index]] = [photos[index], photos[index - 1]];
    this.set({ photos });
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
      this.toastr.success('Link copied');
    } catch {
      this.toastr.error('The link could not be copied. Select it and copy it yourself.');
    }
  }

  undo(): void {
    this.value.set(structuredClone(this.service.profile()));
    this.tried.set(false);
  }

  save(): void {
    this.tried.set(true);
    if (this.busy()) {
      return;
    }
    if (Object.keys(this.problems()).length) {
      this.toastr.error('Please correct the marked fields');
      return;
    }
    const v = this.value()!;
    const profile: IGymProfile = {
      ...v, name: v.name.trim(), headline: v.headline.trim(), about: v.about.trim(), address: v.address.trim(), city: v.city.trim(), phone: v.phone.trim(),
      email: v.email.trim(), instagram: v.instagram.trim(), facebook: v.facebook.trim(), hours: v.hours.filter(row => row.days.trim() && row.time.trim())
    };
    this.busy.set(true);
    this.service.save(profile).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.undo();
        this.toastr.success(profile.isPublished ? 'Saved. Visitors see it now.' : 'Saved. The page is still hidden.');
      },
      error: problem => this.toastr.error(problemText(problem, 'The page could not be saved. If you added many photos, try fewer.')),
    });
  }
}
