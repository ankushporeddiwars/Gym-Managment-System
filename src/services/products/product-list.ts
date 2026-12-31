import { inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { IProduct } from '../../app/dataModels/models/IProduct';
import { dayOf } from '../members/member-status';
import { ProductService } from './product.service';

/** Loads the products, by name. Add it to the page's `providers`. */
@Injectable()
export class ProductList {
  private readonly service = inject(ProductService);

  readonly products = signal<IProduct[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getProducts().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.products.set(list
        .map(p => ({ ...p, expiresOn: dayOf(p.expiresOn) || null }))
        .sort((a, b) => a.name.localeCompare(b.name))),
      error: () => this.failed.set(true),
    });
  }
}
