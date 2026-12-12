export type Customer = {
  id: string;
  name: string;
  phone: string;
  phone2: string;
  neighborhood: string;
  address: string;
  pboNumber: string;
  lineNumber: string;
  notes: string;
  photos: Photo[];
  pboId?: string;
  createdAt: number;
  updatedAt: number;
};

export type FaultStatus = 'pending' | 'in_progress' | 'completed';

export type Fault = {
  id: string;
  customerId: string;
  customerName: string;
  address: string;
  phone: string;
  phone2?: string;
  pboNumber: string;
  faultType: string;
  description: string;
  date: number;
  photos: Photo[];
  notes: string;
  status: FaultStatus;
  areaId?: string;
  pboId?: string;
  createdAt: number;
  updatedAt: number;
};

export type VisitStatus = 'pending' | 'completed';

export type Visit = {
  id: string;
  customerId: string;
  customerName: string;
  address: string;
  phone: string;
  status: VisitStatus;
  notes: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
};

export type Neighborhood = {
  id: string;
  name: string;
  pboInfo: string;
  cableInfo: string;
  commonFaults: string;
  notes: string;
  photos: Photo[];
  createdAt: number;
  updatedAt: number;
};

export type Area = {
  id: string;
  code: string;
  createdAt: number;
  updatedAt: number;
};

export type Pbo = {
  id: string;
  areaId: string;
  number: string;
  capacity: number; // 8 or 16 ports
  createdAt: number;
  updatedAt: number;
};

export type FaultType = {
  id: string;
  name: string;
  createdAt: number;
};

export type Photo = {
  id: string;
  blob: Blob;
  type: string;
};

export interface Schema {
  customers: Customer;
  faults: Fault;
  visits: Visit;
  neighborhoods: Neighborhood;
  faultTypes: FaultType;
  areas: Area;
  pbos: Pbo;
}

export const STORE_NAMES: (keyof Schema)[] = [
  'customers',
  'faults',
  'visits',
  'neighborhoods',
  'faultTypes',
  'areas',
  'pbos',
];
