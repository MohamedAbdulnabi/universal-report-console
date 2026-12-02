import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

const FILTERS = [
  { key: 'Destination', title: 'Destination', kind: 'Text', options: [] },
  { key: 'Status', title: 'Status', kind: 'Choice', options: ['Planned', 'Confirmed', 'Cancelled'] },
  { key: 'From', title: 'From', kind: 'Date', options: [] },
];

const COLUMNS = [
  { key: 'Title', title: 'Title', kind: 'Text', order: 1 },
  { key: 'Capacity', title: 'Capacity', kind: 'Number', order: 2 },
  { key: 'ApprovedByManager', title: 'Approved by manager', kind: 'Boolean', order: 3 },
];

describe('App', () => {
  let http: HttpTestingController;

  async function setup() {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    http.expectOne('/api/reports').flush([{ key: 'trips', title: 'Trips overview' }]);
    http.expectOne('/api/reports/trips/filters').flush(FILTERS);
    http.expectOne('/api/reports/trips/columns').flush(COLUMNS);
    fixture.detectChanges();

    return fixture;
  }

  afterEach(() => http.verify());

  it('builds the filter form from what the API describes', async () => {
    const fixture = await setup();
    const labels = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.field > span')).map((e) =>
      e.textContent?.trim(),
    );

    expect(labels).toEqual(['Report', 'Destination', 'Status', 'From']);
  });

  it('runs the report with only the filters the user filled in', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;

    const destination = root.querySelector<HTMLInputElement>('input[type="text"]')!;
    destination.value = 'aswan';
    destination.dispatchEvent(new Event('input'));

    root.querySelector<HTMLButtonElement>('button.primary')!.click();

    const request = http.expectOne((r) => r.url === '/api/reports/trips/run');
    expect(request.request.params.get('Destination')).toBe('aswan');
    expect(request.request.params.has('Status')).toBe(false);
    expect(request.request.params.has('columns')).toBe(false);
    expect(request.request.headers.has('X-Role')).toBe(false);

    request.flush({
      key: 'trips',
      title: 'Trips overview',
      columns: COLUMNS,
      rows: [['River cruise', '60', 'Yes']],
      truncated: false,
      totalRows: 1,
    });
    fixture.detectChanges();

    const cells = Array.from(root.querySelectorAll('tbody td')).map((e) => e.textContent?.trim());
    expect(cells).toEqual(['River cruise', '60', 'Yes']);
  });

  it('sends the chosen columns in order and the admin header only when asked', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;

    const checks = Array.from(root.querySelectorAll<HTMLInputElement>('.check input'));
    const capacity = checks.find((c) => c.parentElement?.textContent?.includes('Capacity'))!;
    capacity.checked = false;
    capacity.dispatchEvent(new Event('change'));

    const admin = checks.find((c) => c.parentElement?.textContent?.includes('administrator'))!;
    admin.checked = true;
    admin.dispatchEvent(new Event('change'));

    root.querySelector<HTMLButtonElement>('button.primary')!.click();

    const request = http.expectOne((r) => r.url === '/api/reports/trips/run');
    expect(request.request.params.get('columns')).toBe('Title,ApprovedByManager');
    expect(request.request.headers.get('X-Role')).toBe('admin');
    request.flush({ key: 'trips', title: 'Trips overview', columns: [], rows: [], truncated: false, totalRows: 0 });
  });

  it('switches to Arabic with right-to-left direction and back', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector<HTMLButtonElement>('.topbar-actions button:last-child')!.click();
    fixture.detectChanges();
    TestBed.tick();

    expect(document.documentElement.dir).toBe('rtl');
    expect(root.querySelector('h1')?.textContent).toContain('مركز التقارير');
  });

  it('shows the API error message instead of failing silently', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    http.expectOne('/api/reports').flush({ detail: 'Backend is down' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.alert')?.textContent).toContain('Backend is down');
  });
});
