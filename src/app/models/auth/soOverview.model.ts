export interface soOverview{
    soNo:number;
    soDate:string;
    customer: number;
    customerRef: string;
    soValue: number;
    status: string;
    userId:[]
  
}
export interface soInvoice extends soOverview {
    soNo:number;
    soDate:string;
   }

   export interface soSearchOderData extends soOverview{
    customerRef: string,
    status: string,
    customerName:string,
    soId:string,
    typeNo: string,
    startDate: string,
    endDate: string,
    userId:[],
    type: string
   }

   export interface soSearchItemData extends soOverview{
    customerName:string,
    customerRef: string,
    status: string,
    soId: number,
    typeNo: string,
    startDate: string,
    endDate: string,
    userId:[],
    type: string
   }