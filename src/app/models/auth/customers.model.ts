export interface Customers{
    cusId:number;
    // subId:number;
    companyName: string;
    addressL1: string;
    addressL2: string;
    pinCode: number;
    state: string;
    cin: boolean;
    gstin:string;
    userId:number;
    pancard:string;
    createdby:number;
    updatedby:number;
    createdOn:number;
    action:"";
}

export interface ADDCUSTOMERS extends Customers {
    [x: string]: any;
    // subId:number;
    companyName: string;
    addressL1: string;
    addressL2: string;
    pinCode: number;
    state: string;
    cin: boolean;
    gstin:string;
    userId:number;
    pancard:string;
    type:string;
  }