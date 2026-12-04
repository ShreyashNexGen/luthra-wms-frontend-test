export interface poOverview{
    poNo:number;
    poDate:string;
    supplier: number;
    supplierRef: string;
    poValue: number;
    status: string;
  
}
export interface poinvoice extends poOverview {
    poNo:number;
    poDate:string;
   }

   export interface poSearchOderData extends poOverview{
    supplierRef: string,
    status: string,
    customerName: number,
    poId:string,
    typeNo: string,
    startDate: string,
    endDate: string,
    userId:[],
    type: string
   }

   export interface poSearchItemData extends poOverview{
    supplierRef: string,
    status: string,
    customerName: number,
    poId: number,
    typeNo: string,
    startDate: string,
    endDate: string
    userId:[],
    type: string
   }
   