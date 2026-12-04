// preinbound.model.ts

export enum PreinboundStatus {
  OPEN             = 'Open',
  IN_PROGRESS      = 'In Progress',
  PARTIAL_COMPLETE = 'Partial Complete',
  COMPLETE         = 'Complete',
  ON_HOLD          = 'On Hold',
  CANCELLED        = 'Cancelled',
  NG_QUALITY       = 'NG Quality',
}

export enum PreinboundType {
  PO  = 'PO',
  STO = 'STO',
}

export enum PreinboundEntry {
  MANUAL     = 'Manual',
  SYSTEM_GEN = 'System_Gen',
}

export enum InboundStep {
  PREINBOUND    = 0,
  QUALITY_CHECK = 1,
  PALLETIZATION = 2,
  PUTAWAY       = 3,
  SUMMARY       = 4,
}
export enum QcStatus {
  PENDING = 'PENDING',
  PASSED  = 'PASSED',
  FAILED  = 'FAILED',
  PARTIAL = 'PARTIAL',
  HOLD    = 'HOLD',
}
export enum InboundStatus {
  OPEN      = 'Open',
  SUBMITTED = 'Submitted',
  CANCELLED = 'Cancelled',
}

// ── Filter Parameters DTO Interface ───────────────────────────────────────
export interface PreinboundFilterParams {
  search?: string;
  status?: string | string[]; // Supports multiple status selections via checkboxes
  type?: PreinboundType | string;
  entry?: PreinboundEntry | string; // Filter by Manual / System_Gen
  orderDate?: string;
  storageLocation?: string;
  step?: InboundStep | number | null;
  page?: number;
  limit?: number;
}

// ── Preinbound header ─────────────────────────────────────────────────────
export interface Preinbound {
  preinboundId:      number;
  manifestQuotation?: string;
  monthlyQuotation?:  string;
  salesDocument?:     string;
  materialDocument?:  string;
  inboundDelivery?:   string;
  supplier?:          string;
  voucherNo:         string;
  pbNo:              string;
  type:              PreinboundType;
  entry?:            PreinboundEntry; // Added entry field
  status:            PreinboundStatus;
  currentStep:       InboundStep;
  createdBy:         string;
  orderDate:         string;
  createdOn?:        string;
  updatedOn?:        string;
  inboundRunsCount?: number;          // count of Submitted inbound sessions for this voucher
  receivedQuantity?: number;
  quantity?:         number;
  qtyToASRS?:        number;
  qtyInASRS?:        number;
  remainingQuantity?: number;
}

export interface PreinboundListResponse {
  data:       Preinbound[];
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
}


export interface PipelineStats {
  preinbound:    number;
  qualityCheck:  number;
  palletization: number;
  putaway:       number;
  summary:       number;
}

export interface PreinboundDetail {
  preinboundDetailId: number;
  itemNo?:            string;
  materialCode?:      string;
  quantity?:          number;
  unit?:              string;
  batch?:             string;
  matId:              number;
  batchNo?:           string;
  receivedQuantity:   number;
  acceptedQuantity?:  number;
  rejectedQuantity?:  number;
  qtyToASRS:          number;
  qtyInASRS:          number;
  barcodeValue?:      string;
  qcStatus?:          QcStatus;
  qcRemarks?:         string;
  qcCheckedBy?:       string;
  qcCheckedAt?:       string;
  matData?:           MaterialMaster;
}

export interface MaterialMaster {
  matId:       number;
  matNo?:      string;
  matCategory?: string;
  desc:   string;
  matType:     string;
  uom:         string;
  manufacture?: string;
  isActive:     boolean;
}

// ── VoucherDetail (returned by GET /voucher-overview) ────────────────────
export interface VoucherDetail {
  preinboundId:      number;
  manifestQuotation?: string;
  monthlyQuotation?:  string;
  salesDocument?:     string;
  materialDocument?:  string;
  inboundDelivery?:   string;
  supplier?:          string;
  voucherNo:         string;
  pbNo:              string;
  type:              PreinboundType;
  entry?:            PreinboundEntry; // Added entry field
  status:            PreinboundStatus;
  currentStep:       InboundStep;
  createdBy:         string;
  orderDate:         string;
  preinboundDetails: PreinboundDetail[]; // was: materials
  materialDetails?:  PreinboundDetail[];
}

// ── Inbound session ────────────────────────────────────────────────────────
export interface Inbound {
  inboundId:        number;
  palletId:         number;
  locationId?:      number | null;
  storageLocation?: string | null;
  voucherNo:        string;
  remarks?:         string;
  status:           InboundStatus;
  submittedAt?:     string;
  createdBy:        number;
  createdOn:        string;
  inboundDetails?:  InboundDetail[];
  detailCount?:     number;
}

// ── InboundDetail (one scan line within a pallet session) ─────────────────
export interface InboundDetail {
  inboundDetailId:    number;
  inboundId:          number;
  preinboundDetailId?: number;
  matId:              number;
  batchNo?:           string;
  quantity:           number;
  scannedAt:          string;
  matData?:           MaterialMaster;
}

// ── Scan context (returned by GET /search/scan) ────────────────────────────
export interface ScanContextResult {
  mode:         'barcode' | 'voucher';
  preinboundId: number;
  voucherNo:    string;
  pbNo:         string;
  currentStep:  InboundStep;
  status:       PreinboundStatus;
  details:      ScanDetailBalance[];
}

export interface ScanDetailBalance {
  preinboundDetailId: number;
  matId:              number;
  batchNo?:           string;
  expectedQty:        number;
  totalReceived:      number;
  remainingQty:       number;
  barcodeValue?:      string;
}

// ── Inbound stats ─────────────────────────────────────────────────────────
export interface InboundStats {
  open:      number;
  submitted: number;
  cancelled: number;
}