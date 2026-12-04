export interface MonthEmp{
    id:number;
    username: string;
    email: string;
    mobile: number;
    name: string;
    isActive: boolean;
    // action:""
    password:string

}
export interface ADDMONTH extends MonthEmp {

userId:number,
month:string,
year:string
}