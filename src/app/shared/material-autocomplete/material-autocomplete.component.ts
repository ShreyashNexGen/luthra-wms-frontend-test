import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  CdkConnectedOverlay,
  ConnectedPosition,
  Overlay,
  OverlayModule,
  ScrollStrategy,
} from '@angular/cdk/overlay';
import { Subject, of, catchError, debounceTime, switchMap, take, takeUntil } from 'rxjs';

import { Material, MaterialService } from '@core/services/auth/material.service';

/**
 * Mat No / Description search box.
 *
 * - Works with formControlName; the control value is the numeric matId (or null).
 * - Results render in a CDK overlay (attached to <body>) so they are never
 *   clipped by table cells / `overflow: hidden` / scroll containers.
 * - (materialSelected) emits the full Material on pick, or null on clear, so a
 *   parent row can fill Category / Type / UOM / Description immediately.
 * - Keyboard: ↑ ↓ Enter Esc Tab.
 */
@Component({
  selector: 'app-material-autocomplete',
  standalone: true,
  imports: [CommonModule, OverlayModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MaterialAutocompleteComponent),
      multi: true,
    },
  ],
  template: `
    <!-- highlight helper -->
    <ng-template #hl let-text="text">
      <ng-container *ngFor="let p of parts(text)"
        ><mark class="hit" *ngIf="p.hit">{{ p.t }}</mark
        ><ng-container *ngIf="!p.hit">{{ p.t }}</ng-container></ng-container
      >
    </ng-template>

    <div
      class="ma-field"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      [class.focused]="focused"
      [class.disabled]="disabled"
      [class.dirty]="dirty"
    >
      <svg class="ma-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7"></circle>
        <path d="M20 20l-3.5-3.5"></path>
      </svg>

      <input
        #inputEl
        class="ma-input"
        type="text"
        autocomplete="off"
        spellcheck="false"
        role="combobox"
        aria-autocomplete="list"
        [attr.aria-expanded]="open"
        [attr.aria-controls]="uid + '-list'"
        [attr.aria-activedescendant]="activeIndex >= 0 ? uid + '-opt-' + activeIndex : null"
        [placeholder]="placeholder"
        [value]="query"
        [title]="selected ? query : ''"
        [disabled]="disabled"
        (input)="onInput($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
        (keydown)="onKeydown($event)"
      />

      <span class="ma-spinner" *ngIf="loading" aria-hidden="true"></span>
      <button
        type="button"
        class="ma-clear"
        *ngIf="!loading && selected && !disabled"
        tabindex="-1"
        title="Clear material"
        (mousedown)="clear($event)"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"
             stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
    </div>

    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayWidth]="panelWidth"
      [cdkConnectedOverlayScrollStrategy]="scrollStrategy"
      [cdkConnectedOverlayPush]="true"
    >
      <div class="ma-panel" role="listbox" [attr.id]="uid + '-list'" (mousedown)="$event.preventDefault()">

        <div class="ma-state" *ngIf="term.length < 2">
          Type at least 2 characters of a Mat No or description
        </div>

        <ng-container *ngIf="term.length >= 2">
          <div class="ma-state" *ngIf="loading && !results.length">Searching materials…</div>
          <div class="ma-state ma-error" *ngIf="error && !loading">
            Couldn’t load materials. Keep typing to try again.
          </div>
          <div class="ma-state" *ngIf="!loading && !error && searched && !results.length">
            No active material matches “{{ term }}”
          </div>

          <div class="ma-list" *ngIf="results.length" [class.stale]="loading">
            <div
              *ngFor="let m of results; let i = index"
              class="ma-option"
              role="option"
              [attr.id]="uid + '-opt-' + i"
              [class.active]="i === activeIndex"
              [class.current]="m.matId === value"
              (mousemove)="activeIndex = i"
              (mousedown)="pick($event, m)"
            >
              <div class="ma-line1">
                <span class="ma-no">
                  <ng-container *ngTemplateOutlet="hl; context: { text: m.matNo || '#' + m.matId }"></ng-container>
                </span>
                <span class="ma-desc">
                  <ng-container *ngTemplateOutlet="hl; context: { text: m.desc }"></ng-container>
                </span>
                <span class="ma-uom" *ngIf="m.uom">{{ m.uom }}</span>
              </div>
              <div class="ma-line2">
                <span class="ma-chip chip-cat" *ngIf="m.matCategory">{{ m.matCategory }}</span>
                <span class="ma-chip chip-type" *ngIf="m.matType" [ngClass]="'chip-type-' + m.matType.toLowerCase()">
                  {{ m.matType }}
                </span>
                <span class="ma-meta" *ngIf="m.matGroup">Group {{ m.matGroup }}</span>
                <span class="ma-meta">ID {{ m.matId }}</span>
              </div>
            </div>
          </div>

          <div class="ma-footer" *ngIf="results.length >= 20">
            Showing the first 20 matches. Keep typing to narrow down.
          </div>
        </ng-container>
      </div>
    </ng-template>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; }

    /* ---------------- field ---------------- */
    .ma-field {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 28px;
      box-sizing: border-box;
      padding: 0 6px 0 8px;
      background: #fff;
      border: 1px solid #c5cedb;
      border-radius: 5px;
      transition: border-color .15s, box-shadow .15s, background .15s;
    }
    .ma-field:hover { border-color: #94a3b8; }
    .ma-field.focused {
      border-color: #1976d2;
      box-shadow: 0 0 0 3px rgba(25, 118, 210, .14);
    }
    .ma-field.dirty { background: #fef3c7; border-color: #fcd34d; }
    .ma-field.disabled { background: #f1f5f9; opacity: .7; }

    .ma-icon { width: 13px; height: 13px; flex-shrink: 0; color: #94a3b8; }
    .ma-field.focused .ma-icon { color: #1976d2; }

    .ma-input {
      flex: 1;
      min-width: 0;
      height: 100%;
      padding: 0;
      border: 0;
      outline: 0;
      background: transparent;
      font: inherit;
      font-size: 11.5px;
      font-weight: 600;
      color: #0f172a;
      text-overflow: ellipsis;
    }
    .ma-input::placeholder { color: #9aa5b5; font-weight: 500; }

    .ma-clear {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      flex-shrink: 0;
    }
    .ma-clear svg { width: 11px; height: 11px; }
    .ma-clear:hover { background: #fee2e2; color: #dc2626; }

    .ma-spinner {
      width: 13px;
      height: 13px;
      flex-shrink: 0;
      border: 2px solid #dbeafe;
      border-top-color: #1976d2;
      border-radius: 50%;
      animation: ma-spin .7s linear infinite;
    }
    @keyframes ma-spin { to { transform: rotate(360deg); } }

    /* ---------------- dropdown panel ---------------- */
    .ma-panel {
      background: #fff;
      border: 1px solid #cfd8e3;
      border-radius: 8px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, .16), 0 2px 6px rgba(15, 23, 42, .08);
      overflow: hidden;
      font-family: inherit;
    }
    .ma-state {
      padding: 14px 14px;
      font-size: 11.5px;
      color: #64748b;
      text-align: center;
    }
    .ma-state.ma-error { color: #b91c1c; }

    .ma-list { max-height: 300px; overflow-y: auto; padding: 4px; transition: opacity .15s; }
    .ma-list.stale { opacity: .55; }

    .ma-option {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 7px 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    .ma-option.active { background: #eff6ff; }
    .ma-option.current { box-shadow: inset 3px 0 0 #1976d2; }

    .ma-line1 { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
    .ma-no {
      flex-shrink: 0;
      font-family: 'Courier New', monospace;
      font-size: 11.5px;
      font-weight: 800;
      color: #1e3a5f;
    }
    .ma-desc {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
      font-weight: 600;
      color: #1e293b;
    }
    .ma-uom { flex-shrink: 0; font-size: 10px; font-weight: 700; color: #64748b; }

    .ma-line2 { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
    .ma-chip {
      padding: 0 7px;
      border-radius: 999px;
      font-size: 9.5px;
      font-weight: 700;
      line-height: 16px;
    }
    .chip-cat { background: #dbeafe; color: #1e3a8a; }
    .chip-type { background: #f1f5f9; color: #475569; }
    .chip-type-liquid { background: #ecfeff; color: #155e75; }
    .chip-type-solid  { background: #fef3c7; color: #92400e; }
    .chip-type-powder { background: #f3e8ff; color: #6b21a8; }
    .chip-type-gas    { background: #fce7f3; color: #9d174d; }
    .ma-meta { font-size: 10px; color: #94a3b8; font-weight: 600; }

    mark.hit { background: #fde68a; color: inherit; border-radius: 2px; padding: 0 1px; }

    .ma-footer {
      padding: 6px 12px;
      border-top: 1px solid #eef2f6;
      background: #f8fafc;
      font-size: 10px;
      color: #94a3b8;
      text-align: center;
    }
  `],
})
export class MaterialAutocompleteComponent implements ControlValueAccessor, OnDestroy {
  @Input() placeholder = 'Search Mat No or Description…';
  /** Kept for backward compatibility with the previous version; descriptions now truncate via CSS. */
  @Input() hintLength = 40;
  /** Highlights the field amber (used by the edit page to flag changed cells). */
  @Input() dirty = false;
  /** Full Material on pick, null when the field is cleared. */
  @Output() materialSelected = new EventEmitter<Material | null>();

  @ViewChild('inputEl') inputEl!: ElementRef<HTMLInputElement>;
  @ViewChild(CdkConnectedOverlay) overlayDir?: CdkConnectedOverlay;

  private static seq = 0;
  private static cache = new Map<number, Material>();
  readonly uid = 'ma-' + ++MaterialAutocompleteComponent.seq;

  readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ];
  scrollStrategy: ScrollStrategy;

  query = '';
  typing = false;
  focused = false;
  open = false;
  loading = false;
  searched = false;
  error = false;
  disabled = false;
  panelWidth = 460;

  results: Material[] = [];
  activeIndex = -1;
  selected: Material | null = null;
  value: number | null = null;

  private search$ = new Subject<string>();
  private destroy$ = new Subject<void>();

  private onChange: (v: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(
    private materialSvc: MaterialService,
    private overlay: Overlay,
    private host: ElementRef<HTMLElement>,
  ) {
    this.scrollStrategy = this.overlay.scrollStrategies.reposition();

    this.search$
      .pipe(
        debounceTime(250),
        switchMap((term) =>
          term.length < 2
            ? of([] as Material[])
            : this.materialSvc.searchMaterialOptions(term).pipe(
                catchError(() => {
                  this.error = true;
                  return of([] as Material[]);
                }),
              ),
        ),
        takeUntil(this.destroy$),
      )
      .subscribe((list) => {
        list.forEach((m) => MaterialAutocompleteComponent.cache.set(m.matId, m));
        this.results = list;
        this.loading = false;
        this.searched = true;
        this.activeIndex = list.length ? 0 : -1;
        // panel height changed — let CDK re-check flip/push
        setTimeout(() => this.overlayDir?.overlayRef?.updatePosition());
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** What the user has actually typed (empty while the box just shows the selected label). */
  get term(): string {
    return this.typing ? this.query.trim() : '';
  }

  // ───────────────────────── ControlValueAccessor ─────────────────────────

  writeValue(id: number | string | null): void {
    const numeric = id === null || id === undefined || id === '' ? null : Number(id);
    this.value = numeric;
    this.typing = false;

    if (numeric === null || Number.isNaN(numeric)) {
      this.selected = null;
      this.query = '';
      return;
    }

    const cached = MaterialAutocompleteComponent.cache.get(numeric);
    if (cached) {
      this.selected = cached;
      this.query = this.labelOf(cached);
      return;
    }

    this.selected = null;
    this.query = `#${numeric}`;
    this.materialSvc
      .getMaterialById(numeric)
      .pipe(take(1), takeUntil(this.destroy$))
      .subscribe({
        next: (m) => {
          MaterialAutocompleteComponent.cache.set(m.matId, m);
          if (this.value === numeric) {
            this.selected = m;
            if (!this.typing) this.query = this.labelOf(m);
          }
        },
        error: () => { /* keep "#id" fallback label */ },
      });
  }

  registerOnChange(fn: (v: number | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { this.disabled = isDisabled; }

  // ───────────────────────────── UI handlers ─────────────────────────────

  onInput(ev: Event): void {
    const text = (ev.target as HTMLInputElement).value;
    this.query = text;
    this.typing = true;
    this.error = false;
    this.searched = false;

    const t = text.trim();
    if (t.length < 2) {
      this.results = [];
      this.loading = false;
      this.activeIndex = -1;
    } else {
      this.loading = true;
    }

    this.openPanel();
    this.search$.next(t);
  }

  onFocus(): void {
    this.focused = true;
    if (this.selected && !this.typing) {
      // select the label so typing replaces it in one go
      setTimeout(() => this.inputEl?.nativeElement.select());
    }
  }

  onBlur(): void {
    this.focused = false;
    this.onTouched();
    this.closePanel();
    this.revert();
  }

  onKeydown(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!this.open) this.openPanel();
        else this.move(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (this.open) this.move(-1);
        break;
      case 'Enter':
        if (this.open) {
          e.preventDefault(); // never submit the surrounding form from here
          const m = this.results[this.activeIndex];
          if (m) this.choose(m);
        }
        break;
      case 'Escape':
        if (this.open) {
          e.preventDefault();
          e.stopPropagation();
          this.closePanel();
          this.revert();
        }
        break;
      case 'Tab':
        this.closePanel();
        break;
    }
  }

  pick(ev: MouseEvent, m: Material): void {
    ev.preventDefault(); // keep input focused, avoid blur race
    this.choose(m);
  }

  clear(ev: MouseEvent): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.selected = null;
    this.value = null;
    this.query = '';
    this.typing = false;
    this.results = [];
    this.searched = false;
    this.onChange(null);
    this.materialSelected.emit(null);
    this.inputEl?.nativeElement.focus();
  }

  // ───────────────────────────── internals ─────────────────────────────

  private choose(m: Material): void {
    MaterialAutocompleteComponent.cache.set(m.matId, m);
    this.selected = m;
    this.value = m.matId;
    this.query = this.labelOf(m);
    this.typing = false;
    this.onChange(m.matId);
    this.onTouched();
    this.materialSelected.emit(m);
    this.closePanel();
  }

  private openPanel(): void {
    if (this.disabled) return;
    this.panelWidth = Math.min(Math.max(this.host.nativeElement.getBoundingClientRect().width, 440), 580);
    this.open = true;
  }

  private closePanel(): void {
    this.open = false;
    this.activeIndex = this.results.length ? 0 : -1;
  }

  private revert(): void {
    this.typing = false;
    if (this.selected) this.query = this.labelOf(this.selected);
    else if (this.value === null) this.query = '';
  }

  private move(delta: number): void {
    const n = this.results.length;
    if (!n) return;
    this.activeIndex = (this.activeIndex + delta + n) % n;
    setTimeout(() =>
      document.getElementById(`${this.uid}-opt-${this.activeIndex}`)?.scrollIntoView({ block: 'nearest' }),
    );
  }

  private labelOf(m: Material): string {
    const no = m.matNo?.trim() || `#${m.matId}`;
    return m.desc ? `${no} — ${m.desc}` : no;
  }

  /** Splits text into plain / highlighted segments for the current search term. */
  parts(text: string | null | undefined): { t: string; hit: boolean }[] {
    const s = text ?? '';
    const needle = this.term.toLowerCase();
    if (!needle) return [{ t: s, hit: false }];

    const lower = s.toLowerCase();
    const out: { t: string; hit: boolean }[] = [];
    let i = 0;
    while (i < s.length) {
      const j = lower.indexOf(needle, i);
      if (j === -1) {
        out.push({ t: s.slice(i), hit: false });
        break;
      }
      if (j > i) out.push({ t: s.slice(i, j), hit: false });
      out.push({ t: s.slice(j, j + needle.length), hit: true });
      i = j + needle.length;
    }
    return out.length ? out : [{ t: s, hit: false }];
  }
}