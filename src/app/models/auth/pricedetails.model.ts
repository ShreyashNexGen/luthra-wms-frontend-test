export interface PriceList {
    priceListName:string
    companyName:string
    useCategory:string
    isActive:string
    userId:number
}
export interface PricelistDetails {
    matCode: number
    isActive: string
    priceListId: number
    uom: string
    unitPtrice: number
    userId: number
}