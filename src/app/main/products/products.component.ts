import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { expiryState, matchesProduct, needsAttention, stockState, stockValue } from '../../../services/products/product-figures';
import { ProductList } from '../../../services/products/product-list';

type Part = 'Sold' | 'Attention' | 'Old';

/** What the gym sells, how much is left, and what has to be ordered. */
@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  providers: [ProductList],
  templateUrl: './products.component.html',
  styles: `
    .tools .choices { margin: 0; }
    .tools select { width: auto; min-width: 11rem; }
    small { display: block; color: var(--gym-muted); }
    .badge + .badge { margin-left: 0.3rem; }
    @media (max-width: 640px) {
      .table-box table th:nth-child(2), .table-box table td:nth-child(2):not([colspan]) { display: none; }
      .table-box table td { white-space: normal; }
      .table-box table tr > * { padding-inline: 0.3rem; }
      .badge + .badge { margin: 0.3rem 0 0; }
    }
  `
})
export class ProductsComponent implements OnInit {
  readonly list = inject(ProductList);
  private readonly now = new Date();

  readonly stockState = stockState;
  readonly expiryState = (product: Parameters<typeof expiryState>[0]) => expiryState(product, this.now);

  readonly part = signal<Part>('Sold');
  private readonly sold = computed(() => this.list.products().filter(p => p.active));
  private readonly attention = computed(() => this.sold().filter(p => needsAttention(p, this.now)));
  private readonly old = computed(() => this.list.products().filter(p => !p.active));
  readonly parts = computed(() => [
    { part: 'Sold' as Part, text: `Products ${this.sold().length}` },
    { part: 'Attention' as Part, text: `Needs attention ${this.attention().length}` },
    { part: 'Old' as Part, text: `Not sold any more ${this.old().length}` },
  ]);
  private readonly ofPart = computed(() => ({ Sold: this.sold(), Attention: this.attention(), Old: this.old() })[this.part()]);

  readonly search = signal('');
  readonly category = signal('');
  readonly categories = computed(() => Array.from(new Set(this.list.products().map(p => p.category))).sort());
  readonly shown = computed(() => this.ofPart().filter(p => (!this.category() || p.category === this.category()) && matchesProduct(p, this.search())));
  readonly value = computed(() => stockValue(this.shown()));

  ngOnInit(): void {
    this.list.load();
  }
}
