export interface Users {
  id: number;
  username: string;
  email: string;
  mobile: number;
  name: string;
  isActive: boolean;
  action: '';
  password: string;
}
export interface ADDUSERS extends Users {
  email: string;
  username: string;
  name: string;
  mobile: number;
  // password: string;
  isActive:any
}

export class serachUserDto{
    name: string;
}
