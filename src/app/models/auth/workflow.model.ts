export interface workflow{
    workflowNo:number;
    userId:number;
    refId: number,
    description: string,
    initiator: string,
    pendingWith: string;
    wstatus: string;
    followDateInitiator: string;
    followDatePendingWith:string;
    remarks: string
}


export interface workflowup{
    workflowNo: number
    pendingWith: number
    wstatus: string
    followDatePendingWith: string
    followDateInitiator: string
    userId:number
}

    export interface Chat {
    workflowNo: number
    userId:number
    message: string
    }

