export interface dcModel{
    typeNo:string
}

export interface CreateDCModel extends dcModel{
    objects:any
}

export interface CreateDCStoreModel extends dcModel{
    store:any
}