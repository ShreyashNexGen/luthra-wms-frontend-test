export interface autoDcModel{
    soId:number,
    serialNo: string;
}
export interface createAutoDcModel extends autoDcModel{
    dc:any;
    store:any
}

export interface autoMatCode extends autoDcModel{
    matCode: number;
}