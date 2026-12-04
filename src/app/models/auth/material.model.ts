export interface Material {
  matId: number;
  hsn: string;
  typeNo: string;
  shortDesc: string;
  longDesc: string;
  manufacturer: string;
  location: string;
  tax: number;
  userId: number;
  createdby: number;
  updatedby: number;
  createdOn: number;
  KeepSrNo: boolean;
  minQty: number;
  stepQty: number;
  uom: string;
  action: '';
}

export interface ADDMATERIAL extends Material {
  hsn: string;
  typeNo: string;
  shortDesc: string;
  longDesc: string;
  manufacturer: string;
  location: string;
  userId: number;
  keepSrNo: boolean;
  minQty: number;
  stepQty: number;
  uom: string;
}
