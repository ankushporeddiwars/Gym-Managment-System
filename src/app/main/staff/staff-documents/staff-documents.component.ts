import { Component, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';
import { toDay } from '../../../../services/members/member-status';
import { StaffService } from '../../../../services/staff/staff.service';
import { documentKinds, IStaffDocument } from '../../../dataModels/models/IStaff';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { problemText } from '../../../../services/server-problem';

const largest = 2 * 1024 * 1024;
const types: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const endingOf = (fileName: string): string => fileName.split('.').pop()!.toLowerCase();

/** The documents of one person: add, download and delete. */
@Component({
  selector: 'app-staff-documents',
  standalone: true,
  imports: [DatePipe],
  template: `
    <h2>Documents</h2>
    @if (failed()) {
    <p class="msg">The documents could not be loaded. <button type="button" class="btn btn-primary btn-sm" (click)="load()">Try again</button></p>
    } @else {
    <ul>
      @for (item of documents(); track item.documentId) {
      <li>
        <div><b>{{ item.kind }}</b><small>{{ item.fileName }}, {{ sizeOf(item) }}, {{ item.addedOn | date:'dd/MM/yyyy' }}</small></div>
        <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" [attr.aria-label]="'Download ' + item.fileName" (click)="download(item)">Download</button>
        <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" [attr.aria-label]="'Delete ' + item.fileName" (click)="remove(item)">Delete</button>
      </li>
      } @empty { <li class="msg">{{ loading() ? 'Loading…' : 'No documents yet.' }}</li> }
    </ul>
    <label for="kind" class="matHeading">Add a document</label>
    <select #kind id="kind" class="form-control form-select">@for (name of kinds; track name) { <option>{{ name }}</option> }</select>
    <input #file type="file" class="form-control" aria-label="File" accept=".pdf,.jpg,.jpeg,.png" [disabled]="busy()" (change)="add(kind.value, file.files?.[0])" />
    <p class="msg">PDF, JPG or PNG, up to 2 MB.</p>
    <div role="alert">@if (problem()) { <p class="field-error">{{ problem() }}</p> }</div>
    }
  `,
  styles: `
    h2 { margin: 0 0 0.6rem; font: 700 1.25rem/1.2 var(--gym-font); }
    ul { margin: 0 0 1.2rem; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; padding: 0.7rem 0; }
    li + li { border-top: 1px solid var(--gym-line); }
    li > div { flex: 1 1 100%; overflow-wrap: anywhere; }
    small { display: block; color: var(--gym-muted); font-size: 0.92rem; }
    select { margin-bottom: 0.6rem; }
    .msg { margin: 0.4rem 0 0; }
  `
})
export class StaffDocumentsComponent implements OnInit {
  readonly staffId = input.required<number>();

  private readonly service = inject(StaffService);
  private readonly toastr = inject(ToastrService);
  private readonly dialog = inject(MatDialog);
  private readonly file = viewChild<ElementRef<HTMLInputElement>>('file');

  readonly kinds = documentKinds;
  readonly documents = signal<IStaffDocument[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly problem = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.service.getDocuments(this.staffId()).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: list => this.documents.set(list),
      error: () => this.failed.set(true),
    });
  }

  sizeOf(item: IStaffDocument): string {
    return item.size < 1024 * 1024 ? `${Math.max(1, Math.round(item.size / 1024))} KB` : `${(item.size / 1024 / 1024).toFixed(1)} MB`;
  }

  async add(kind: string, file: File | undefined): Promise<void> {
    if (!file || this.busy()) {
      return;
    }
    this.problem.set(!types[endingOf(file.name)] ? 'Choose a PDF, JPG or PNG file.'
      : file.size > largest ? 'This file is larger than 2 MB.' : !file.size ? 'This file is empty.' : '');
    if (this.problem()) {
      this.clear();
      return;
    }
    this.busy.set(true);
    let content: string;
    try {
      content = await toBase64(file);
    } catch {
      this.busy.set(false);
      this.clear();
      this.problem.set('This file could not be read.');
      return;
    }
    this.service.addDocument({
      StaffId: this.staffId(), Kind: kind, FileName: file.name, Size: file.size, AddedOn: toDay(new Date()), Content: content
    }).pipe(finalize(() => {
      this.busy.set(false);
      this.clear();
    })).subscribe({
      next: () => {
        this.toastr.success('Document added');
        this.load();
      },
      error: problem => this.toastr.error(problemText(problem, 'The document could not be added')),
    });
  }

  download(item: IStaffDocument): void {
    this.busy.set(true);
    this.service.getFile(item.documentId).pipe(finalize(() => this.busy.set(false))).subscribe({
      next: ({ content }) => {
        const bytes = Uint8Array.from(atob(content), char => char.charCodeAt(0));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([bytes], { type: types[endingOf(item.fileName)] ?? 'application/octet-stream' }));
        link.download = item.fileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      },
      error: problem => this.toastr.error(problemText(problem, 'The document could not be downloaded')),
    });
  }

  remove(item: IStaffDocument): void {
    const ref = this.dialog.open(ConfirmDialogComponent);
    ref.componentInstance.confirmMessage = `Delete ${item.fileName}? This cannot be undone.`;
    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.service.removeDocument(item.documentId).pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => {
          this.toastr.success('Document deleted');
          this.load();
        },
        error: problem => this.toastr.error(problemText(problem, 'The document could not be deleted')),
      });
    });
  }

  /** So the same file can be chosen again. */
  private clear(): void {
    const box = this.file()?.nativeElement;
    if (box) {
      box.value = '';
    }
  }
}

const toBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  // "data:application/pdf;base64,JVBERi0…"
  reader.onload = () => resolve(String(reader.result).split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});
