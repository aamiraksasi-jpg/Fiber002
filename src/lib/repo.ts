import { getAll, get, put, remove, bulkPut, clearAll } from './db';
import type { Customer, Fault, Visit, Neighborhood, FaultType, FaultStatus, VisitStatus, Photo, Schema, Area, Pbo } from './types';

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const DB_VERSION_TAG = 1;

export interface BackupData {
  app: 'fibernexa';
  version: number;
  exportedAt: number;
  data: {
    customers: Customer[];
    faults: Fault[];
    visits: Visit[];
    neighborhoods: Neighborhood[];
    faultTypes: FaultType[];
    areas?: Area[];
    pbos?: Pbo[];
  };
}

// ---------- Customers ----------
export const listCustomers = () => getAll('customers');
export const getCustomer = (id: string) => get('customers', id);
export const saveCustomer = (c: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'> & Partial<Customer>) => {
  const now = Date.now();
  const record: Customer = {
    ...c,
    id: c.id ?? uid(),
    createdAt: c.createdAt ?? now,
    updatedAt: now,
  };
  return put('customers', record).then(() => record);
};
export const deleteCustomer = (id: string) => remove('customers', id);

// Old records stored photos as photosBefore/photosAfter; normalize them into the
// single photos list so legacy data is preserved and never duplicated.
export function normalizeFault(f: Fault): Fault {
  if (f.photos) return f;
  const legacy = [...((f as Partial<Fault> & { photosBefore?: Photo[] }).photosBefore ?? []), ...((f as Partial<Fault> & { photosAfter?: Photo[] }).photosAfter ?? [])];
  return { ...f, photos: legacy };
}

// ---------- Faults ----------
export const listFaults = async () => (await getAll('faults')).map(normalizeFault);
export const saveFault = (f: Omit<Fault, 'id' | 'createdAt' | 'updatedAt'> & Partial<Fault>) => {
  const now = Date.now();
  const record: Fault = {
    ...f,
    id: f.id ?? uid(),
    createdAt: f.createdAt ?? now,
    updatedAt: now,
  };
  return put('faults', record).then(() => record);
};
export const deleteFault = (id: string) => remove('faults', id);

// ---------- Visits ----------
export const listVisits = () => getAll('visits');
export const saveVisit = (v: Omit<Visit, 'id' | 'createdAt' | 'updatedAt'> & Partial<Visit>) => {
  const now = Date.now();
  const record: Visit = {
    ...v,
    id: v.id ?? uid(),
    createdAt: v.createdAt ?? now,
    updatedAt: now,
  };
  return put('visits', record).then(() => record);
};
export const deleteVisit = (id: string) => remove('visits', id);

// ---------- Neighborhoods ----------
export const listNeighborhoods = () => getAll('neighborhoods');
export const saveNeighborhood = (n: Omit<Neighborhood, 'id' | 'createdAt' | 'updatedAt'> & Partial<Neighborhood>) => {
  const now = Date.now();
  const record: Neighborhood = {
    ...n,
    id: n.id ?? uid(),
    createdAt: n.createdAt ?? now,
    updatedAt: now,
  };
  return put('neighborhoods', record).then(() => record);
};
export const deleteNeighborhood = (id: string) => remove('neighborhoods', id);

// ---------- Areas (neighborhood shortcuts) ----------
export const listAreas = () => getAll('areas');
export const saveArea = async (code: string, id?: string): Promise<Area> => {
  const trimmed = code.trim();
  const existing = await listAreas();
  const dup = existing.find((a) => a.code.toLowerCase() === trimmed.toLowerCase() && a.id !== id);
  if (dup) throw new Error('duplicate');
  const now = Date.now();
  const record: Area = { id: id ?? uid(), code: trimmed, createdAt: existing.find((a) => a.id === id)?.createdAt ?? now, updatedAt: now };
  await put('areas', record);
  return record;
};
// Delete only allowed when no PBO references the area.
export const canDeleteArea = async (areaId: string): Promise<boolean> => {
  const pbos = await listPbos();
  return !pbos.some((p) => p.areaId === areaId);
};
export const deleteArea = async (id: string): Promise<boolean> => {
  if (!(await canDeleteArea(id))) return false;
  await remove('areas', id);
  return true;
};

// ---------- PBO boxes ----------
export const listPbos = () => getAll('pbos');
export const getPbo = (id: string) => get('pbos', id);
export const savePbo = async (areaId: string, number: string, capacity: number, id?: string): Promise<Pbo> => {
  const trimmed = number.trim();
  if (!areaId) throw new Error('no-area');
  const existing = await listPbos();
  const dup = existing.find((p) => p.areaId === areaId && p.number === trimmed && p.id !== id);
  if (dup) throw new Error('duplicate');
  const now = Date.now();
  const record: Pbo = {
    id: id ?? uid(),
    areaId,
    number: trimmed,
    capacity: capacity === 16 ? 16 : 8,
    createdAt: existing.find((p) => p.id === id)?.createdAt ?? now,
    updatedAt: now,
  };
  await put('pbos', record);
  return record;
};
// Deleting a PBO detaches it from faults/customers but never deletes those records:
// their text fields (pboNumber) remain as a historical reference.
export const deletePbo = (id: string) => remove('pbos', id);
export const listPbosByArea = async (areaId: string) =>
  (await listPbos()).filter((p) => p.areaId === areaId).sort((a, b) => a.number.localeCompare(b.number, 'en', { numeric: true }));

// ---------- Linked record counts ----------
export const countCustomersByPbo = async (pboId: string) =>
  (await listCustomers()).filter((c) => c.pboId === pboId).length;
export const countFaultsByPbo = async (pboId: string) =>
  (await listFaults()).filter((f) => f.pboId === pboId).length;

// ---------- Fault Types ----------
export const listFaultTypes = () => getAll('faultTypes');
export const saveFaultType = (name: string, id?: string) =>
  put('faultTypes', { id: id ?? uid(), name, createdAt: Date.now() } satisfies FaultType);
export const deleteFaultType = (id: string) => remove('faultTypes', id);

// ---------- Fault/Visit status helpers ----------
export const setStatusFault = async (id: string, status: FaultStatus) => {
  const fault = await get('faults', id);
  if (fault) await put('faults', { ...fault, status, updatedAt: Date.now() });
};
export const setStatusVisit = async (id: string, status: VisitStatus) => {
  const visit = await get('visits', id);
  if (visit) await put('visits', { ...visit, status, updatedAt: Date.now() });
};

// ---------- Backup / Restore ----------
function collectPhotos(items: { photos?: Photo[] }[]): Map<string, Blob> {
  const map = new Map<string, Blob>();
  for (const item of items) {
    for (const photo of item.photos ?? []) {
      map.set(photo.id, photo.blob);
    }
  }
  return map;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, type: string): Blob {
  const [, data] = base64.split(',');
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export async function exportBackup(): Promise<Blob> {
  const [customers, faults, visits, neighborhoods, faultTypes, areas, pbos] = await Promise.all([
    listCustomers(),
    listFaults(),
    listVisits(),
    listNeighborhoods(),
    listFaultTypes(),
    listAreas(),
    listPbos(),
  ]);

  const photoMap = collectPhotos([...customers, ...faults, ...neighborhoods]);
  const photos: Record<string, string> = {};
  for (const [id, blob] of photoMap) {
    photos[id] = await blobToBase64(blob);
  }

  const backup: BackupData = {
    app: 'fibernexa',
    version: DB_VERSION_TAG,
    exportedAt: Date.now(),
    data: { customers, faults, visits, neighborhoods, faultTypes, areas, pbos },
  };
  return new Blob([JSON.stringify({ ...backup, photos })], { type: 'application/json' });
}

export async function restoreBackup(file: File): Promise<void> {
  const text = await file.text();
  const parsed = JSON.parse(text) as BackupData & { photos?: Record<string, string> };

  if (parsed.app !== 'fibernexa' || !parsed.data) {
    throw new Error('invalid');
  }

  await clearAll();

  const photoBlobs = new Map<string, Blob>();
  for (const [id, base64] of Object.entries(parsed.photos ?? {})) {
    // type is stored inside the base64 data URL
    const type = base64.slice(base64.indexOf(':') + 1, base64.indexOf(';'));
    photoBlobs.set(id, base64ToBlob(base64, type));
  }

  const revive = <T extends { photos?: Photo[] }>(item: T & { photosBefore?: Photo[]; photosAfter?: Photo[] }): T => {
    const reviver = (p: { id: string; type: string }): Photo => ({
      id: p.id,
      type: p.type,
      blob: photoBlobs.get(p.id) ?? new Blob([], { type: p.type }),
    });
    const legacy = [...(item.photosBefore ?? []), ...(item.photosAfter ?? [])].map(reviver);
    const photos = item.photos ? item.photos.map(reviver) : legacy;
    const { photosBefore: _b, photosAfter: _a, ...rest } = item; // eslint-disable-line @typescript-eslint/no-unused-vars
    return { ...(rest as T), photos };
  };

  await Promise.all([
    bulkPut('customers', parsed.data.customers.map(revive)),
    bulkPut('faults', parsed.data.faults.map(revive)),
    bulkPut('visits', parsed.data.visits),
    bulkPut('neighborhoods', parsed.data.neighborhoods.map(revive)),
    bulkPut('faultTypes', parsed.data.faultTypes),
    // Older backup files predate areas/pbos; restore them only when present.
    bulkPut('areas', parsed.data.areas ?? []),
    bulkPut('pbos', parsed.data.pbos ?? []),
  ]);
}

export type { Schema };
