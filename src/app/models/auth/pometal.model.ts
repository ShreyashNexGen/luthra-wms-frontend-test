export interface metalData{
    data:any
}
export interface GETMETALDATA extends metalData {
    // sNo: string;
    // matId: number;
    typeNo: string;
    // totalprice: number;
    // qtyBooked: number;
    // unitRate: number;
    // action : string
  }

  export interface metalDetails extends metalData{
    fullPo:any
}