export type SortDirection = 'asc' | 'desc' | '';

/**
 * Client-side sorting and page tracking for calcite-table, which pages rows
 * itself but has no column sorting.
 *
 * Usage in a component:
 *   table = new TableSort<Row>('created_date', 'desc');
 *   ...subscribe(data => this.table.setData(data));
 *
 * Usage in a template:
 *   <calcite-table [pageSize]="10" [currentPage]="table.page"
 *                  (calciteTablePageChange)="table.onPageChange($event)">
 *     <calcite-table-row slot="table-header">
 *       <calcite-table-cell class="sort-header"
 *         (click)="table.toggle('created_date')"
 *         (keydown.enter)="table.toggle('created_date')">
 *         <span class="sort-header-label">Date
 *           <calcite-icon scale="s" [icon]="table.icon('created_date')"
 *             [textLabel]="table.iconLabel('created_date')"
 *             [class.unsorted]="!table.isSorted('created_date')"></calcite-icon>
 *         </span>
 *       </calcite-table-cell>
 *     </calcite-table-row>
 *     @for (row of table.rows; track row) { ... }
 *   </calcite-table>
 *
 * Clicking a header cycles ascending -> descending -> unsorted, like
 * Material's sort header did.
 */
export class TableSort<T> {
  /** The rows in display order. Bind the table body to this. */
  rows: T[] = [];
  /** Current calcite-table page (1-based). Reset to 1 when the data changes. */
  page = 1;

  private source: T[] = [];

  constructor(
    public active: string = '',
    public direction: SortDirection = 'asc',
    /** Optional per-column value getters, for columns that aren't plain properties. */
    private valueGetters: Record<string, (row: T) => unknown> = {},
  ) {}

  setData(data: T[] | null | undefined): void {
    this.source = [...(data ?? [])];
    this.page = 1;
    this.apply();
  }

  toggle(column: string): void {
    if (this.active !== column) {
      this.active = column;
      this.direction = 'asc';
    } else {
      this.direction =
        this.direction === 'asc' ? 'desc' : this.direction === 'desc' ? '' : 'asc';
    }
    this.apply();
  }

  /** True when the table is currently sorted by this column. */
  isSorted(column: string): boolean {
    return this.active === column && this.direction !== '';
  }

  /** Calcite icon for a sortable header: up/down when sorted, a neutral up-down otherwise. */
  icon(column: string): string {
    if (!this.isSorted(column)) {
      return 'arrow-up-down';
    }
    return this.direction === 'asc' ? 'arrow-up' : 'arrow-down';
  }

  /** Accessible text for the header icon. */
  iconLabel(column: string): string {
    if (!this.isSorted(column)) {
      return 'not sorted';
    }
    return this.direction === 'asc' ? 'sorted ascending' : 'sorted descending';
  }

  onPageChange(event: Event): void {
    const table = event.target as HTMLElement & { currentPage?: number };
    this.page = table.currentPage ?? 1;
  }

  private apply(): void {
    const rows = [...this.source];
    if (this.active && this.direction) {
      const getter =
        this.valueGetters[this.active] ?? ((row: T) => (row as Record<string, unknown>)[this.active]);
      const factor = this.direction === 'asc' ? 1 : -1;
      rows.sort((a, b) => compareValues(getter(a), getter(b)) * factor);
    }
    this.rows = rows;
  }
}

/** Compares numbers, dates and strings; empty values sort last. */
function compareValues(a: unknown, b: unknown): number {
  const aEmpty = a === null || a === undefined || a === '';
  const bEmpty = b === null || b === undefined || b === '';
  if (aEmpty || bEmpty) {
    return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  }
  const av = a instanceof Date ? a.getTime() : (a as number);
  const bv = b instanceof Date ? b.getTime() : (b as number);
  return av < bv ? -1 : av > bv ? 1 : 0;
}
