import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ReportInfo {
  key: string;
  title: string;
}

export type ColumnKind = 'Text' | 'Number' | 'Boolean' | 'Date';
export type FilterKind = 'Text' | 'Number' | 'Boolean' | 'Date' | 'Choice';

export interface ReportColumn {
  key: string;
  title: string;
  kind: ColumnKind;
  order: number;
}

export interface FilterField {
  key: string;
  title: string;
  kind: FilterKind;
  options: string[];
}

export interface ReportTable {
  key: string;
  title: string;
  columns: ReportColumn[];
  rows: string[][];
  truncated: boolean;
  totalRows: number;
}

export type ExportFormat = 'csv' | 'html';

export interface RunQuery {
  filters: Record<string, string>;
  columns: string[];
  admin: boolean;
}

const BASE = '/api/reports';

@Injectable({ providedIn: 'root' })
export class ReportApi {
  private readonly http = inject(HttpClient);

  reports(): Observable<ReportInfo[]> {
    return this.http.get<ReportInfo[]>(BASE);
  }

  columns(key: string): Observable<ReportColumn[]> {
    return this.http.get<ReportColumn[]>(`${BASE}/${encodeURIComponent(key)}/columns`);
  }

  filters(key: string): Observable<FilterField[]> {
    return this.http.get<FilterField[]>(`${BASE}/${encodeURIComponent(key)}/filters`);
  }

  run(key: string, query: RunQuery): Observable<ReportTable> {
    return this.http.get<ReportTable>(`${BASE}/${encodeURIComponent(key)}/run`, {
      params: this.params(query),
      headers: this.headers(query),
    });
  }

  /** The browser sends no custom headers on a download, so exports are fetched as blobs. */
  export(key: string, format: ExportFormat, query: RunQuery): Observable<Blob> {
    return this.http.get(`${BASE}/${encodeURIComponent(key)}/run`, {
      params: this.params(query).set('format', format),
      headers: this.headers(query),
      responseType: 'blob',
    });
  }

  private params(query: RunQuery): HttpParams {
    let params = new HttpParams();

    for (const [name, value] of Object.entries(query.filters)) {
      if (value.trim() !== '') {
        params = params.set(name, value.trim());
      }
    }

    if (query.columns.length > 0) {
      params = params.set('columns', query.columns.join(','));
    }

    return params;
  }

  private headers(query: RunQuery): Record<string, string> {
    return query.admin ? { 'X-Role': 'admin' } : {};
  }
}
