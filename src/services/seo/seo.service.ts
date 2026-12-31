import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { environment } from '../../config/api-endpoint-settings';
import { SERVER_STATUS } from './server-status';

export interface PageDetails {
  title: string;
  description?: string;
  /** The one address of this page, without the site: "/gym/iron-temple". Pages without it stay out of Google. */
  path?: string;
  picture?: string | null;
  /** The content in the words of schema.org. */
  data?: object;
}

/** What Google and link previews read about a public page. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly status = inject(SERVER_STATUS, { optional: true });

  /** "https://yourdomain.com" */
  readonly site = environment.siteUrl || this.document.location.origin;

  /** Replaces everything the page before has set. */
  set({ title, description, path, picture, data }: PageDetails): void {
    const url = path && this.site + path;
    this.title.setTitle(title);
    this.tag('name', 'description', description);
    this.tag('name', 'robots', url ? null : 'noindex');
    this.tag('property', 'og:type', url && 'website');
    this.tag('property', 'og:title', url && title);
    this.tag('property', 'og:description', url && description);
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', url && picture);
    this.element('link', 'canonical', url, link => {
      link.setAttribute('rel', 'canonical');
      link.setAttribute('href', url!);
    });
    this.element('script', 'page-data', url && data, script => {
      script.setAttribute('type', 'application/ld+json');
      // Without "<" no text of a gym can end the script.
      script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    });
  }

  /** The page was not found (404), or cannot be shown now (503: Google comes back later). */
  fail(status: 404 | 503, title: string): void {
    this.set({ title });
    this.status?.(status);
  }

  private tag(kind: 'name' | 'property', key: string, content?: string | null): void {
    if (content) {
      this.meta.updateTag({ [kind]: key, content });
    } else {
      this.meta.removeTag(`${kind}="${key}"`);
    }
  }

  private element(name: string, id: string, wanted: unknown, fill: (element: Element) => void): void {
    const old = this.document.getElementById(id);
    if (!wanted) {
      old?.remove();
      return;
    }
    const element = old ?? this.document.createElement(name);
    element.id = id;
    fill(element);
    if (!old) {
      this.document.head.appendChild(element);
    }
  }
}
