import { Component, input, model } from '@angular/core';
import { allPages, PageGroup, pageGroups } from '../../../../services/access/access-rules';

/** All pages of the menu with a tick box, and one for each group. */
@Component({
  selector: 'app-page-picker',
  standalone: true,
  template: `
    <div class="tools">
      <button type="button" class="btn btn-secondary btn-sm" (click)="pages.set(all)">Tick all</button>
      <button type="button" class="btn btn-secondary btn-sm" (click)="pages.set(fixed())">Untick all</button>
      <span class="msg" aria-live="polite">{{ pages().length }} of {{ all.length }} pages</span>
    </div>
    <div class="groups">
      @for (group of groups; track group.name) {
      <fieldset>
        <legend class="visually-hidden">{{ group.name }}</legend>
        <label class="whole"><input #whole type="checkbox" class="form-check-input" [checked]="count(group) === group.pages.length"
          [indeterminate]="count(group) > 0 && count(group) < group.pages.length" [disabled]="group.pages.length === 1 && fixed().includes(group.pages[0].path)"
          (change)="tick(paths(group), whole.checked)" /> {{ group.pages.length === 1 && group.pages[0].name !== group.name ? group.name + ': ' + group.pages[0].name : group.name }}</label>
        @if (group.pages.length > 1) {
        @for (page of group.pages; track page.path) {
        <label><input #box type="checkbox" class="form-check-input" [checked]="pages().includes(page.path)" [disabled]="fixed().includes(page.path)"
          (change)="tick([page.path], box.checked)" /> <span>{{ page.name }}@if (off().includes(page.path)) { <small>Off for everybody in Gym Settings</small> }</span></label>
        }
        }
      </fieldset>
      }
    </div>
  `,
  styles: `
    .groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: 0.8rem; }
    fieldset { margin: 0; padding: 0.8rem 1rem; border: 1.5px solid var(--gym-line); border-radius: 1rem; }
    label { display: flex; gap: 0.6rem; align-items: center; min-height: 2.1rem; cursor: pointer; }
    label:not(.whole) { padding-left: 0.6rem; }
    .whole { font-weight: 700; }
    input { flex: none; margin: 0; }
    input:indeterminate { border-color: var(--gym-action); background-color: var(--gym-action); }
    small { display: block; color: var(--gym-muted); }
  `
})
export class PagePickerComponent {
  readonly pages = model.required<string[]>();
  /** Always ticked. */
  readonly fixed = input<string[]>([]);
  /** Marked as switched off in Gym Settings. */
  readonly off = input<string[]>([]);
  readonly groups = pageGroups;
  readonly all = allPages;

  readonly paths = (group: PageGroup) => group.pages.map(page => page.path);
  count(group: PageGroup): number {
    return group.pages.filter(page => this.pages().includes(page.path)).length;
  }

  /** Kept in the order of the menu. */
  tick(paths: string[], isOn: boolean): void {
    this.pages.update(pages => allPages.filter(path => this.fixed().includes(path) || (paths.includes(path) ? isOn : pages.includes(path))));
  }
}
