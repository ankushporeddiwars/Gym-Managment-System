import { Channel } from '../../../dataModels/models/IMessage';
import { Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { fillText, sampleValues, textFor, textMessageParts, unknownWords, Values } from '../../../../services/messages/message-rules';

/** The words of a message, with buttons for the parts that differ per member, and how it will look. */
@Component({
  selector: 'app-message-text',
  standalone: true,
  template: `
    <div>
      <label class="matHeading" [for]="id()">Message <strong>*</strong></label>
      <textarea #box class="form-control" rows="6" maxlength="1000" [id]="id()" [value]="text()" (input)="text.set(box.value)"></textarea>
      <div class="words" role="group" aria-label="Insert">
        @for (word of words(); track word) {
        <button type="button" class="btn btn-secondary btn-sm" (click)="insert(word)">{{ '{' + word + '}' }}</button>
        }
      </div>
      @if (!text().trim()) { <div class="field-error">Write a message.</div> }
      @if (unknown().length) { <div class="field-error">{{ unknown().join(', ') }} cannot be filled in. Use the buttons above.</div> }
    </div>
    <div>
      <div class="matHeading">How it looks</div>
      <p class="bubble">{{ preview() }}</p>
      @if (channel() === 'Text message') { <small>{{ parts() === 1 ? 'Fits in one text message.' : 'Counts as ' + parts() + ' text messages for each member.' }}</small> }
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1rem 1.2rem; }
    .words { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.6rem; }
    small { display: block; margin-top: 0.4rem; color: var(--gym-muted); }
    .bubble { margin: 0; padding: 0.9rem 1.1rem; border-radius: 1rem; background: var(--gym-tint); white-space: pre-line; overflow-wrap: anywhere; }
  `
})
export class MessageTextComponent {
  readonly id = input('messageText');
  readonly words = input.required<string[]>();
  readonly channel = input<Channel>('WhatsApp');
  /** Shown instead of the sample values. */
  readonly values = input<Values>({});
  readonly text = model.required<string>();
  private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>('box');

  readonly unknown = computed(() => unknownWords(this.text(), this.words()));
  readonly preview = computed(() => textFor(this.channel(), fillText(this.text(), { ...sampleValues, ...this.values() })));
  readonly parts = computed(() => textMessageParts(this.preview()));

  /** Puts the word where the cursor is. */
  insert(word: string): void {
    const box = this.box().nativeElement;
    box.setRangeText(`{${word}}`, box.selectionStart, box.selectionEnd, 'end');
    this.text.set(box.value);
    box.focus();
  }
}
