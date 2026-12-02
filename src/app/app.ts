import { HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, computed, effect, inject, signal } from '@angular/core';
import { ExportFormat, FilterField, ReportApi, ReportColumn, ReportInfo, ReportTable, RunQuery } from './report-api';
import { Lang, MESSAGES, MessageKey } from './i18n';

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly api = inject(ReportApi);
  private readonly document = inject(DOCUMENT);

  protected readonly lang = signal<Lang>('en');
  protected readonly dark = signal(false);
  protected readonly reports = signal<ReportInfo[]>([]);
  protected readonly selectedKey = signal('');
  protected readonly filterFields = signal<FilterField[]>([]);
  protected readonly columns = signal<ReportColumn[]>([]);
  protected readonly filterValues = signal<Record<string, string>>({});
  protected readonly selectedColumns = signal<Set<string>>(new Set());
  protected readonly admin = signal(false);
  protected readonly table = signal<ReportTable | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly isRtl = computed(() => this.lang() === 'ar');
  protected readonly allColumnsSelected = computed(
    () => this.columns().length > 0 && this.selectedColumns().size === this.columns().length,
  );

  constructor() {
    effect(() => {
      const root = this.document.documentElement;
      root.lang = this.lang();
      root.dir = this.isRtl() ? 'rtl' : 'ltr';
      root.classList.toggle('dark', this.dark());
    });

    this.api.reports().subscribe({
      next: (reports) => {
        this.reports.set(reports);
        if (reports.length === 1) {
          this.selectReport(reports[0].key);
        }
      },
      error: (e) => this.fail(e),
    });
  }

  protected t(key: MessageKey): string {
    return MESSAGES[this.lang()][key];
  }

  protected filterValue(key: string): string {
    return this.filterValues()[key] ?? '';
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected checkedOf(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected toggleLang(): void {
    this.lang.update((l) => (l === 'en' ? 'ar' : 'en'));
  }

  protected selectReport(key: string): void {
    this.selectedKey.set(key);
    this.table.set(null);
    this.error.set('');
    this.filterFields.set([]);
    this.columns.set([]);
    this.filterValues.set({});
    this.selectedColumns.set(new Set());

    if (!key) {
      return;
    }

    this.api.filters(key).subscribe({ next: (f) => this.filterFields.set(f), error: (e) => this.fail(e) });
    this.api.columns(key).subscribe({
      next: (c) => {
        this.columns.set(c);
        this.selectedColumns.set(new Set(c.map((x) => x.key)));
      },
      error: (e) => this.fail(e),
    });
  }

  protected setFilter(key: string, value: string): void {
    this.filterValues.update((v) => ({ ...v, [key]: value }));
  }

  protected toggleColumn(key: string, checked: boolean): void {
    this.selectedColumns.update((set) => {
      const next = new Set(set);
      if (checked) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }

  protected toggleAllColumns(checked: boolean): void {
    this.selectedColumns.set(checked ? new Set(this.columns().map((c) => c.key)) : new Set());
  }

  protected resetFilters(): void {
    this.filterValues.set({});
    this.table.set(null);
  }

  protected run(): void {
    const key = this.selectedKey();
    if (!key) {
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.api.run(key, this.query()).subscribe({
      next: (table) => {
        this.table.set(table);
        this.loading.set(false);
      },
      error: (e) => this.fail(e),
    });
  }

  protected download(format: ExportFormat): void {
    const key = this.selectedKey();
    if (!key) {
      return;
    }

    this.api.export(key, format, this.query()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (format === 'html') {
          window.open(url, '_blank');
        } else {
          const link = this.document.createElement('a');
          link.href = url;
          link.download = `${key}.csv`;
          link.click();
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (e) => this.fail(e),
    });
  }

  protected cell(value: string, kind: string): string {
    if (kind === 'Boolean') {
      return value === 'Yes' ? this.t('yes') : value === 'No' ? this.t('no') : value;
    }
    return value;
  }

  private query(): RunQuery {
    const order = this.columns().map((c) => c.key);
    const selected = order.filter((k) => this.selectedColumns().has(k));
    return {
      filters: this.filterValues(),
      columns: selected.length === order.length ? [] : selected,
      admin: this.admin(),
    };
  }

  private fail(error: unknown): void {
    this.loading.set(false);
    if (error instanceof HttpErrorResponse) {
      this.error.set(error.error?.detail ?? error.error?.title ?? error.message);
    } else {
      this.error.set(String(error));
    }
  }
}
