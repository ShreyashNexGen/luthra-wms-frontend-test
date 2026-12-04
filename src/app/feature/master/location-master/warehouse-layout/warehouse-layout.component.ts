import {
  Component, OnInit, OnDestroy, HostListener, ElementRef, ViewChild,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin, Observable, takeUntil } from 'rxjs';
import {
  LocationService,
  Location as ApiLocation,
  LocationStatus,
  LocationStats,
} from '@core/services/auth/locations.service';
import { ActivatedRoute } from '@angular/router';
import { Title } from '@angular/platform-browser';
export interface WarehouseLocation {
  locationCode:    string;
  stacker:         string;
  side:            string;
  depth:           string;
  row:             number;
  column:          number;
  status:          LocationStatus;
  palletId?:       string | number | null;
  material?:       string | null;
  weight?:         number | null;
  palletPresent:   boolean;
  materialPresent: boolean;
  type?:           'Solid' | 'Liquid' | 'Other' | null;
}

export interface RackFace {
  label:      string;
  depthLabel: string;
  locations:  WarehouseLocation[][];
}

export interface StackerBlock {
  id:         string;
  leftRacks:  RackFace[];
  rightRacks: RackFace[];
}

export interface TooltipData {
  location: WarehouseLocation;
  x: number;
  y: number;
}

export interface StatSegment {
  cls:   string;
  count: number;
  label: string;
}

const STACKER_CONFIG = [
  {
    id: 'S1',
    left:  [{ depth: 'D2', depthLabel: 'D2 (Back)' },  { depth: 'D1', depthLabel: 'D1 (Front)' }],
    right: [{ depth: 'D1', depthLabel: 'D1 (Front)' }, { depth: 'D2', depthLabel: 'D2 (Back)' }],
  },
  {
    id: 'S2',
    left:  [{ depth: 'D2', depthLabel: 'D2 (Back)' },  { depth: 'D1', depthLabel: 'D1 (Front)' }],
    right: [{ depth: 'D1', depthLabel: 'D1 (Front)' }, { depth: 'D2', depthLabel: 'D2 (Back)' }],
  },
  {
    id: 'S3',
    left:  [{ depth: 'D2', depthLabel: 'D2 (Back)' },  { depth: 'D1', depthLabel: 'D1 (Front)' }],
    right: [{ depth: 'D1', depthLabel: 'D1 (Front)' }],
  },
];

const RACK_FACE_WIDTH = 170;
const RACK_GRID_WIDTH = 136;
const RACK_HEADER_OFFSET = 34;
const AISLE_WIDTH     = 64;
const FACE_GAP        = 5;
const FOCUS_PADDING_X = 40;
const FOCUS_NATURAL_HEIGHT = 455;
const COLUMN_CELL_HEIGHT = 8;
const COLUMN_RULER_TOP_OFFSET = 27;
const FIT_CANVAS_PADDING_X = 32;
const FIT_CANVAS_PADDING_Y = 24;
const SCROLL_CANVAS_PADDING = 20;
const PAN_STEP = 120;
const ZOOM_SCROLL_THRESHOLD = 1.0;

@Component({
  selector: 'app-warehouse-layout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './warehouse-layout.component.html',
  styleUrls: ['./warehouse-layout.component.scss'],
})
export class Warehouse2dLayoutComponent implements OnInit, OnDestroy {

  viewMode: 'overview' | 'focus' = 'overview';
  focusedStacker: string | null  = null;

  zoom = 1;
  readonly ZOOM_STEP = 0.05;
  readonly ZOOM_MIN  = 0.3;
  readonly ZOOM_MAX  = 2.0;
  readonly panStep = PAN_STEP;

  @ViewChild('focusWrap', { static: false }) focusWrapRef!: ElementRef<HTMLDivElement>;

  searchQuery     = '';
  searchResult:   WarehouseLocation | null = null;
  searchHighlight = '';

  tooltip: TooltipData | null = null;
  selectedLocation: WarehouseLocation | null = null;

  isLoading      = true;
  isLoadingStats = true;
  loadingMessage = 'Loading warehouse locations...';

  apiStatus:     'live' | 'mock' | 'error' | 'loading' = 'loading';
  apiStatusLabel = 'CONNECTING...';

  stackers:     StackerBlock[] = [];
  allLocations: WarehouseLocation[] = [];

  stats: LocationStats = {
    total: 0, occupied: 0, emptyPallet: 0,
    reserved: 0, blocked: 0, maintenance: 0, empty: 0,
  };

  stackerStatus: Record<string, string> = { S1: 'IDLE', S2: 'IDLE', S3: 'IDLE' };

  readonly rowLabels = [5, 4, 3, 2, 1];
  readonly colTicks  = [1, 8, 16, 24, 32];

  private destroy$ = new Subject<void>();
  private locationMap = new Map<string, WarehouseLocation>();

  constructor(private locationSvc: LocationService, private cdr: ChangeDetectorRef, private route: ActivatedRoute, private title: Title) {}

  ngOnInit(): void {
  this.title.setTitle('Warehouse Layout');
  this.loadFromBackend();

  this.route.queryParams.subscribe(params => {
    const search = params['search'];

    if (search) {
      // wait until locations are loaded
      const interval = setInterval(() => {
        if (!this.isLoading) {
          this.searchQuery = search;
          this.onSearch();
          clearInterval(interval);
        }
      }, 100);
    }
  });
}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setViewMode(mode: 'overview' | 'focus'): void {
    this.viewMode = mode;
    if (mode === 'overview') this.selectedLocation = null;
    this.cdr.detectChanges();
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  openFocus(stackerId: string): void {
    this.focusedStacker   = stackerId;
    this.viewMode         = 'focus';
    this.selectedLocation = null;
    this.zoom             = 1;
    this.cdr.detectChanges();
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  zoomIn(): void {
    this.zoom = Math.min(this.ZOOM_MAX, +(this.zoom + this.ZOOM_STEP).toFixed(2));
    this.afterZoomChange();
  }

  zoomOut(): void {
    this.zoom = Math.max(this.ZOOM_MIN, +(this.zoom - this.ZOOM_STEP).toFixed(2));
    this.afterZoomChange();
  }

  zoomReset(): void {
    this.zoom = 1;
    this.cdr.detectChanges();
    setTimeout(() => {
      const el = this.focusWrapRef?.nativeElement;
      if (el) el.scrollTo({ left: 0, top: 0, behavior: 'auto' });
      this.cdr.detectChanges();
    }, 0);
  }

  zoomPct(): string { return Math.round(this.zoom * 100) + '%'; }

  isZoomedIn(): boolean {
    return this.zoom > ZOOM_SCROLL_THRESHOLD;
  }

  private afterZoomChange(): void {
    this.cdr.detectChanges();
    setTimeout(() => this.cdr.detectChanges(), 0);
  }

  getFitTransform(): string {
    const scale = this.getFitScale();
    if (this.isZoomedIn()) return `scale(${scale})`;
    return `translateX(-50%) scale(${scale})`;
  }

  getScrollInnerWidth(): number {
    const scaledWidth = this.getFocusCanvasNaturalWidth() * this.getFitScale();
    const viewportWidth = this.focusWrapRef?.nativeElement?.clientWidth ?? 0;
    return Math.ceil(Math.max(viewportWidth, this.getScrollCanvasLeft() + scaledWidth + SCROLL_CANVAS_PADDING));
  }

  getScrollInnerHeight(): number {
    const scaledHeight = this.getFocusCanvasNaturalHeight() * this.getFitScale();
    const viewportHeight = this.focusWrapRef?.nativeElement?.clientHeight ?? 0;
    return Math.ceil(Math.max(viewportHeight, this.getScrollCanvasTop() + scaledHeight + SCROLL_CANVAS_PADDING));
  }

  getScrollCanvasLeft(): number {
    const el = this.focusWrapRef?.nativeElement;
    if (!el) return SCROLL_CANVAS_PADDING;

    const scaledWidth = this.getFocusCanvasNaturalWidth() * this.getFitScale();
    return Math.max(SCROLL_CANVAS_PADDING, (el.clientWidth - scaledWidth) / 2);
  }

  getScrollCanvasTop(): number {
    return 12;
  }

  getFitScale(): number {
    if (!this.focusedStacker) return 1;

    const naturalWidth = this.getFocusCanvasNaturalWidth();
    const naturalHeight = this.getFocusCanvasNaturalHeight();
    let availableWidth = 0;
    let availableHeight = 0;

    if (this.focusWrapRef?.nativeElement) {
      availableWidth = this.focusWrapRef.nativeElement.clientWidth - FIT_CANVAS_PADDING_X;
      availableHeight = this.focusWrapRef.nativeElement.clientHeight - FIT_CANVAS_PADDING_Y;
    } else {
      availableWidth = window.innerWidth - 60;
      availableHeight = window.innerHeight - 260;
    }

    if (availableWidth <= 0 || availableHeight <= 0 || naturalWidth <= 0 || naturalHeight <= 0) return 1;

    const fitScale = Math.min(availableWidth / naturalWidth, availableHeight / naturalHeight);
    return Math.min(fitScale * this.zoom, this.ZOOM_MAX);
  }

  getFocusCanvasNaturalHeight(): number {
    return FOCUS_NATURAL_HEIGHT;
  }

  getFocusCanvasNaturalWidth(): number {
    if (!this.focusedStacker) return 1000;
    const cfg = STACKER_CONFIG.find(s => s.id === this.focusedStacker);
    if (!cfg) return 1000;
    const totalFaces = cfg.left.length + cfg.right.length;
    return totalFaces * RACK_FACE_WIDTH + AISLE_WIDTH + totalFaces * FACE_GAP + FOCUS_PADDING_X;
  }

  getSideWidth(faceCount: number): number {
    if (faceCount <= 0) return 0;
    return faceCount * RACK_FACE_WIDTH + (faceCount - 1) * FACE_GAP;
  }

  getRackGridWidth(): number {
    return RACK_GRID_WIDTH;
  }

  getRackBlockWidth(faceCount: number): number {
    if (faceCount <= 0) return 0;
    return faceCount * RACK_GRID_WIDTH + (faceCount - 1) * (RACK_HEADER_OFFSET + FACE_GAP);
  }

  getRackHeaderGroupWidth(faceCount: number): number {
    if (faceCount <= 0) return 0;
    return RACK_HEADER_OFFSET + this.getRackBlockWidth(faceCount);
  }

  getColumnTickTop(column: number): number {
    return COLUMN_RULER_TOP_OFFSET + (column - 1) * COLUMN_CELL_HEIGHT;
  }

  panBy(dx: number, dy: number): void {
    const el = this.focusWrapRef?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
  }

  panCenter(): void {
    const el = this.focusWrapRef?.nativeElement;
    if (!el) return;
    el.scrollTo({
      left: (el.scrollWidth  - el.clientWidth)  / 2,
      top:  (el.scrollHeight - el.clientHeight) / 2,
      behavior: 'smooth',
    });
  }

  onCanvasScroll(): void {}

  getStackerStats(stk: StackerBlock): StatSegment[] {
    const allFaces = [...stk.leftRacks, ...stk.rightRacks];
    const flat = allFaces.flatMap(f => f.locations.flat());

    const counts = {
      occupied:    flat.filter(l => l.status === LocationStatus.OCCUPIED).length,
      emptyPallet: flat.filter(l => l.status === LocationStatus.EMPTY_PALLET).length,
      reserved:    flat.filter(l => l.status === LocationStatus.RESERVED).length,
      blocked:     flat.filter(l => l.status === LocationStatus.BLOCKED).length,
      maintenance: flat.filter(l => l.status === LocationStatus.MAINTENANCE).length,
      empty:       flat.filter(l => l.status === LocationStatus.EMPTY).length,
    };

    return [
      { cls: 'cell-occupied',     count: counts.occupied,    label: 'Occupied'     },
      { cls: 'cell-empty-pallet', count: counts.emptyPallet, label: 'Empty Pallet' },
      { cls: 'cell-reserved',     count: counts.reserved,    label: 'Reserved'     },
      { cls: 'cell-blocked',      count: counts.blocked,     label: 'Blocked'      },
      { cls: 'cell-maintenance',  count: counts.maintenance, label: 'Maintenance'  },
      { cls: 'cell-empty',        count: counts.empty,       label: 'Empty'        },
    ].filter(s => s.count > 0);
  }

  private loadFromBackend(): void {
    this.isLoading      = true;
    this.isLoadingStats = true;
    this.loadingMessage = 'Loading warehouse locations...';
    this.apiStatus      = 'loading';
    this.apiStatusLabel = 'CONNECTING...';

    forkJoin({
      locs:  this.fetchAllLocations(),
      stats: this.locationSvc.getSummaryStats(),
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: ({ locs, stats }) => {
        this.stats          = stats;
        this.isLoadingStats = false;
        this.apiStatus      = 'live';
        this.apiStatusLabel = 'LIVE API';
        this.buildWarehouseFromApi(locs);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Backend unreachable, falling back to mock data', err);
        this.apiStatus      = 'mock';
        this.apiStatusLabel = 'MOCK DATA';
        this.buildWarehouseMock();
        this.computeStatsFromLocal();
        this.isLoading      = false;
        this.isLoadingStats = false;
      },
    });
  }

  private fetchAllLocations(): Observable<ApiLocation[]> {
    return new Observable(observer => {
      const pageSize = 500;
      let page = 1;
      const collected: ApiLocation[] = [];

      const fetchPage = () => {
        this.loadingMessage = `Loading locations... (${collected.length} fetched)`;
        this.locationSvc.getLocations({}, page, pageSize)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (res) => {
              collected.push(...res.data);
              if (collected.length >= res.total || !res.data.length) {
                observer.next(collected);
                observer.complete();
              } else {
                page++;
                fetchPage();
              }
            },
            error: (err) => observer.error(err),
          });
      };

      fetchPage();
    });
  }
private normalizeType(t?: string | null): 'Solid' | 'Liquid' | 'Other' | null {
  if (t === 'Solid' || t === 'Liquid' || t === 'Other') return t;
  return null;
}
  private buildWarehouseFromApi(apiLocs: ApiLocation[]): void {
    const mapped: WarehouseLocation[] = apiLocs.map(l => ({
      locationCode:    l.locationCode,
      stacker:         `S${l.stackerNumber}`,
      side:            l.direction,
      depth:           l.dipNumber,
      row:             l.rowNumber,
      column:          l.columnNumber,
      status:          l.locationStatus,
      palletId:        l.palletId || null,
      material:        null,
      weight:          null,
      palletPresent:   l.palletPresent,
      materialPresent: l.materialPresent,
      type:            this.normalizeType(l.type),
    }));

    this.allLocations = mapped;
    this.locationMap.clear();
    for (const loc of mapped) this.locationMap.set(loc.locationCode, loc);
    this.buildStackerBlocks();
  }

  private buildWarehouseMock(): void {
    const STATUSES: LocationStatus[] = [
      LocationStatus.EMPTY, LocationStatus.EMPTY, LocationStatus.EMPTY,
      LocationStatus.OCCUPIED, LocationStatus.OCCUPIED, LocationStatus.OCCUPIED,
      LocationStatus.OCCUPIED, LocationStatus.EMPTY_PALLET,
      LocationStatus.RESERVED, LocationStatus.BLOCKED, LocationStatus.MAINTENANCE,
    ];
    let idx = 0;
    const locs: WarehouseLocation[] = [];

    for (const s of STACKER_CONFIG) {
      for (const { depth, side } of [
        ...s.left.map(x  => ({ depth: x.depth, side: 'L0' })),
        ...s.right.map(x => ({ depth: x.depth, side: 'R1' })),
      ]) {
        for (let r = 1; r <= 5; r++) {
          for (let c = 1; c <= 32; c++) {
            const status = STATUSES[idx % STATUSES.length];
            const code   = `${s.id}-C${c}-R${r}-${side}-${depth}`;
            locs.push({
              locationCode:    code,
              stacker:         s.id,
              side,
              depth,
              row:             r,
              column:          c,
              status,
              palletId:        (status === LocationStatus.OCCUPIED || status === LocationStatus.EMPTY_PALLET)
                               ? 1000 + idx : null,
              material:        status === LocationStatus.OCCUPIED ? `MAT${100 + (idx % 50)}` : null,
              weight:          status === LocationStatus.OCCUPIED ? Math.round(200 + (idx % 800)) : null,
              palletPresent:   status === LocationStatus.OCCUPIED || status === LocationStatus.EMPTY_PALLET,
              materialPresent: status === LocationStatus.OCCUPIED,
            });
            idx++;
          }
        }
      }
    }

    this.allLocations = locs;
    this.locationMap.clear();
    for (const loc of locs) this.locationMap.set(loc.locationCode, loc);
    this.buildStackerBlocks();
  }

  private buildStackerBlocks(): void {
    this.stackers = STACKER_CONFIG.map(s => {
      const buildFace = (side: string, depth: string, depthLabel: string): RackFace => {
        const label = `${s.id}-${side}-${depth}`;
        const rows: WarehouseLocation[][] = [];
        for (let r = 5; r >= 1; r--) {
          const cols: WarehouseLocation[] = [];
          for (let c = 1; c <= 32; c++) {
            const code = `${s.id}-C${c}-R${r}-${side}-${depth}`;
            const real = this.locationMap.get(code);
            cols.push(real ?? {
              locationCode: code,
              stacker: s.id,
              side,
              depth,
              row: r,
              column: c,
              status: LocationStatus.EMPTY,
              palletPresent: false,
              materialPresent: false,
            });
          }
          rows.push(cols);
        }
        return { label, depthLabel, locations: rows };
      };

      return {
        id:         s.id,
        leftRacks:  s.left.map(d  => buildFace('L0', d.depth, d.depthLabel)),
        rightRacks: s.right.map(d => buildFace('R1', d.depth, d.depthLabel)),
      };
    });
  }

  private computeStatsFromLocal(): void {
    this.stats = {
      total:       this.allLocations.length,
      occupied:    this.allLocations.filter(l => l.status === LocationStatus.OCCUPIED).length,
      emptyPallet: this.allLocations.filter(l => l.status === LocationStatus.EMPTY_PALLET).length,
      reserved:    this.allLocations.filter(l => l.status === LocationStatus.RESERVED).length,
      blocked:     this.allLocations.filter(l => l.status === LocationStatus.BLOCKED).length,
      maintenance: this.allLocations.filter(l => l.status === LocationStatus.MAINTENANCE).length,
      empty:       this.allLocations.filter(l => l.status === LocationStatus.EMPTY).length,
    };
  }

  statusClass(status: LocationStatus): string {
    const map: Record<LocationStatus, string> = {
      [LocationStatus.EMPTY]:        'cell-empty',
      [LocationStatus.EMPTY_PALLET]: 'cell-empty-pallet',
      [LocationStatus.OCCUPIED]:     'cell-occupied',
      [LocationStatus.RESERVED]:     'cell-reserved',
      [LocationStatus.BLOCKED]:      'cell-blocked',
      [LocationStatus.MAINTENANCE]:  'cell-maintenance',
    };
    return map[status] ?? 'cell-empty';
  }
   typeClass(type?: string | null): string {
    if (type === 'Solid')  return 'type-solid';
    if (type === 'Liquid') return 'type-liquid';
    return '';
  }

  statusLabel(s: LocationStatus): string {
    const map: Record<LocationStatus, string> = {
      [LocationStatus.EMPTY]:        'Empty',
      [LocationStatus.EMPTY_PALLET]: 'Empty Pallet',
      [LocationStatus.OCCUPIED]:     'Occupied',
      [LocationStatus.RESERVED]:     'Reserved',
      [LocationStatus.BLOCKED]:      'Blocked',
      [LocationStatus.MAINTENANCE]:  'Maintenance',
    };
    return map[s] ?? s;
  }

  onSearch(): void {
    const q = this.searchQuery.trim().toUpperCase();
    if (!q) {
      this.searchResult = null;
      this.searchHighlight = '';
      return;
    }

    const found = this.locationMap.get(q)
      ?? this.allLocations.find(l => l.locationCode.toUpperCase() === q);

    this.searchResult    = found ?? null;
    this.searchHighlight = found ? found.locationCode : '';

    if (found) {
      this.openFocus(found.stacker);
    } else {
      alert(`Location "${this.searchQuery}" not found.`);
    }
  }

  clearSearch(): void {
    this.searchQuery     = '';
    this.searchResult    = null;
    this.searchHighlight = '';
  }

  isHighlighted(loc: WarehouseLocation): boolean {
    return !!this.searchHighlight && loc.locationCode === this.searchHighlight;
  }

  showTooltip(event: MouseEvent, loc: WarehouseLocation): void {
    this.tooltip = { x: event.clientX, y: event.clientY, location: loc };
    this.moveTooltip(event);
  }

  moveTooltip(event: MouseEvent): void {
    if (!this.tooltip) return;
    const tooltipWidth = 240;
    const tooltipHeight = 150;
    const gap = 14;
    let x = event.clientX + gap;
    let y = event.clientY + gap;
    if (x > window.innerWidth  - tooltipWidth  - gap) x = event.clientX - tooltipWidth  - gap;
    if (y > window.innerHeight - tooltipHeight - gap) y = event.clientY - tooltipHeight - gap;
    this.tooltip.x = Math.max(gap, x);
    this.tooltip.y = Math.max(gap, y);
  }

  hideTooltip(): void { this.tooltip = null; }

  selectLocation(loc: WarehouseLocation): void {
    this.selectedLocation =
      this.selectedLocation?.locationCode === loc.locationCode ? null : loc;
  }

 @HostListener('document:click', ['$event'])
onDocClick(e: MouseEvent): void {
  const t = e.target as HTMLElement;
  if (!t.closest('.wh-shell')) return;
  if (
    !t.closest('.cell') &&
    !t.closest('.detail-strip') &&
    !t.closest('.focus-zoom-overlay') &&
    !t.closest('.pan-nav-overlay') &&
    !t.closest('.focus-breadcrumb') &&
    !t.closest('.focus-stacker-nav')
  ) {
    this.selectedLocation = null;
  }
}

  @HostListener('window:resize')
  onResize(): void {
    this.cdr.detectChanges();
  }
}
