import type { Customer, Fault, Area, Pbo } from './types';

// ---------- types ----------
export type SearchFieldKey = 'name' | 'phone' | 'landline' | 'pbo' | 'area' | 'faults' | 'notes';
export type SortKey = 'newest' | 'oldest' | 'area' | 'pbo' | 'name';

export const ALL_FIELD_KEYS: SearchFieldKey[] = ['name', 'phone', 'landline', 'pbo', 'area', 'faults', 'notes'];

export const FIELD_LABELS: Record<SearchFieldKey, string> = {
  name: 'اسم العميل',
  phone: 'الهاتف المحمول',
  landline: 'الهاتف الثابت',
  pbo: 'رقم PBO',
  area: 'الحي',
  faults: 'الأعطال',
  notes: 'الملاحظات',
};

export const SORT_LABELS: Record<SortKey, string> = {
  newest: 'الأحدث أولاً',
  oldest: 'الأقدم أولاً',
  area: 'حسب الحي',
  pbo: 'حسب PBO',
  name: 'حسب اسم العميل',
};

export interface CustomerHit {
  customer: Customer;
  /** fields where the query matched (deduped record, all matches listed) */
  labels: string[];
  matchedFaults: Fault[];
  area?: Area;
  pbo?: Pbo;
}

export interface FaultHit {
  fault: Fault;
  labels: string[];
  area?: Area;
  pbo?: Pbo;
}

export interface SearchResults {
  customers: CustomerHit[];
  faults: FaultHit[];
}

export interface DateRange {
  from: number;
  to: number;
}

export interface AdvancedOptions {
  /** subset of fields to search; empty/undefined = all fields */
  fields?: SearchFieldKey[];
  /** registration date window (inclusive) */
  date?: DateRange;
  sort?: SortKey;
}

// ---------- date helpers (local device timezone — Algeria for the user) ----------
const DAY = 86400000;

export function dayStart(d = new Date()): number {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

export function rangeToday(): DateRange {
  const s = dayStart();
  return { from: s, to: s + DAY - 1 };
}

export function rangeYesterday(): DateRange {
  const s = dayStart() - DAY;
  return { from: s, to: s + DAY - 1 };
}

export function rangeLastDays(n: number): DateRange {
  const s = dayStart() - (n - 1) * DAY;
  return { from: s, to: dayStart() + DAY - 1 };
}

/** 'YYYY-MM-DD' parsed as a LOCAL day */
export function rangeSpecificDate(dateStr: string): DateRange {
  const [y, m, d] = dateStr.split('-').map(Number);
  const s = new Date(y, m - 1, d).setHours(0, 0, 0, 0);
  return { from: s, to: s + DAY - 1 };
}

export function rangeFromTo(fromStr: string, toStr: string): DateRange {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const from = new Date(fy, fm - 1, fd).setHours(0, 0, 0, 0);
  const to = new Date(ty, tm - 1, td).setHours(23, 59, 59, 999);
  return { from, to };
}

export const inRange = (ts: number, r?: DateRange): boolean => !r || (ts >= r.from && ts <= r.to);

// ---------- sorting ----------
function areaKeyOfCustomer(h: CustomerHit): string {
  return h.area?.code ?? h.customer.neighborhood ?? '';
}
function pboKeyOfCustomer(h: CustomerHit): string {
  return h.pbo?.number ?? h.customer.pboNumber ?? '';
}

export function sortCustomerHits(hits: CustomerHit[], sort: SortKey): CustomerHit[] {
  const arr = [...hits];
  switch (sort) {
    case 'oldest':
      arr.sort((a, b) => a.customer.createdAt - b.customer.createdAt);
      break;
    case 'name':
      arr.sort((a, b) => a.customer.name.localeCompare(b.customer.name, 'ar'));
      break;
    case 'area':
      arr.sort((a, b) => areaKeyOfCustomer(a).localeCompare(areaKeyOfCustomer(b), 'en'));
      break;
    case 'pbo':
      arr.sort((a, b) => pboKeyOfCustomer(a).localeCompare(pboKeyOfCustomer(b), 'en', { numeric: true }));
      break;
    default:
      arr.sort((a, b) => b.customer.createdAt - a.customer.createdAt);
  }
  return arr;
}

export function sortFaultHits(hits: FaultHit[], sort: SortKey): FaultHit[] {
  const arr = [...hits];
  switch (sort) {
    case 'oldest':
      arr.sort((a, b) => a.fault.date - b.fault.date);
      break;
    case 'name':
      arr.sort((a, b) => a.fault.customerName.localeCompare(b.fault.customerName, 'ar'));
      break;
    case 'area':
      arr.sort((a, b) => (a.area?.code ?? '').localeCompare(b.area?.code ?? '', 'en'));
      break;
    case 'pbo':
      arr.sort((a, b) => (a.pbo?.number ?? a.fault.pboNumber).localeCompare(b.pbo?.number ?? b.fault.pboNumber, 'en', { numeric: true }));
      break;
    default:
      arr.sort((a, b) => b.fault.date - a.fault.date);
  }
  return arr;
}


// Normalize Arabic/Persian digits and text before comparison.
function normalizeSearch(value: unknown): string {
  return String(value ?? '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776))
    .toLowerCase()
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------- main engine ----------
/**
 * Universal smart search. Each record appears at most once; every field that
 * matched is listed in `labels`. Customers are date-filtered by createdAt,
 * faults by their registration date. With an empty query the date window
 * alone selects the records (statistics mode).
 */
export function searchAdvanced(
  query: string,
  customers: Customer[],
  faults: Fault[],
  areas: Area[],
  pbos: Pbo[],
  opts: AdvancedOptions = {}
): SearchResults {
  const fields = opts.fields && opts.fields.length > 0 ? new Set(opts.fields) : null;
  const has = (k: SearchFieldKey) => !fields || fields.has(k);
  const q = normalizeSearch(query);

  const pboById = new Map(pbos.map((p) => [p.id, p]));
  const areaById = new Map(areas.map((a) => [a.id, a]));
  const areaByCode = new Map(areas.map((a) => [a.code.toLowerCase(), a]));

  const areaOfCustomer = (c: Customer): Area | undefined => {
    const p = c.pboId ? pboById.get(c.pboId) : undefined;
    return p ? areaById.get(p.areaId) : areaByCode.get(c.neighborhood.toLowerCase()) || undefined;
  };

  // ---- customers ----
  const customerHits = new Map<string, CustomerHit>();
  for (const c of customers) {
    // registration date (createdAt) — never updatedAt
    if (!inRange(c.createdAt, opts.date)) continue;

    const labels: string[] = [];
    const add = (k: SearchFieldKey) => {
      if (has(k) && !labels.includes(FIELD_LABELS[k])) labels.push(FIELD_LABELS[k]);
    };

    if (q) {
      if (has('name') && normalizeSearch(c.name).includes(q)) add('name');
      if (has('notes') && normalizeSearch(c.notes).includes(q)) add('notes');
      if (has('phone') && normalizeSearch(c.phone).includes(q)) add('phone');
      if (has('landline') && normalizeSearch(c.phone2).includes(q)) add('landline');
      if (has('pbo')) {
        const linkedPbo = c.pboId ? pboById.get(c.pboId) : undefined;
        if (normalizeSearch(c.pboNumber).includes(q) || (linkedPbo && normalizeSearch(linkedPbo.number).includes(q))) add('pbo');
      }
      if (has('area')) {
        const a = areaOfCustomer(c);
        if (normalizeSearch(c.neighborhood).includes(q) || (a && normalizeSearch(a.code).includes(q))) add('area');
      }
    }

    // linked faults (scope 'faults')
    const matchedFaults: Fault[] = [];
    for (const f of faults) {
      if (f.customerId !== c.id && (!f.phone2 || f.phone2 !== c.phone2)) continue;
      if (!inRange(f.date, opts.date)) continue;
      const faultMatch =
        normalizeSearch(f.faultType).includes(q) ||
        normalizeSearch(f.description).includes(q) ||
        normalizeSearch(f.notes).includes(q) ||
        normalizeSearch(f.id).includes(q);
      if (!q || (has('faults') && faultMatch)) {
        matchedFaults.push(f);
        if (q && faultMatch) add('faults');
      }
    }

    if (q && labels.length === 0) continue; // no match anywhere
    customerHits.set(c.id, {
      customer: c,
      labels,
      matchedFaults,
      area: areaOfCustomer(c),
      pbo: c.pboId ? pboById.get(c.pboId) : undefined,
    });
  }

  // ---- faults ----
  const faultHits: FaultHit[] = [];
  for (const f of faults) {
    if (!inRange(f.date, opts.date)) continue;
    const labels: string[] = [];
    const p = f.pboId ? pboById.get(f.pboId) : undefined;
    const a = f.areaId ? areaById.get(f.areaId) : p ? areaById.get(p.areaId) : undefined;

    if (q) {
      if (has('name') && normalizeSearch(f.customerName).includes(q)) labels.push(FIELD_LABELS.name);
      if (has('phone') && normalizeSearch(f.phone).includes(q)) labels.push(FIELD_LABELS.phone);
      if (has('landline') && normalizeSearch(f.phone2).includes(q)) labels.push(FIELD_LABELS.landline);
      if (has('pbo') && (normalizeSearch(f.pboNumber).includes(q) || (p && normalizeSearch(p.number).includes(q)))) labels.push(FIELD_LABELS.pbo);
      if (has('area') && a && normalizeSearch(a.code).includes(q)) labels.push(FIELD_LABELS.area);
      if (
        has('faults') &&
        (normalizeSearch(f.faultType).includes(q) ||
          normalizeSearch(f.description).includes(q) ||
          normalizeSearch(f.notes).includes(q) ||
          normalizeSearch(f.id).includes(q))
      ) {
        labels.push(FIELD_LABELS.faults);
      }
      if (labels.length === 0) continue;
    }

    faultHits.push({ fault: f, labels, area: a, pbo: p });
  }

  const sort = opts.sort ?? 'newest';
  return {
    customers: sortCustomerHits([...customerHits.values()], sort),
    faults: sortFaultHits(faultHits, sort),
  };
}
