import { INavbarData } from './helper';

export const navbarData: INavbarData[] = [
  {
    routeLink: '/dashboard',
    icon: 'fal fa-home',
    label: 'Dashboard',
  },
  // {
  //   routeLink: 'orders',
  //   icon: 'fal fa-list',
  //   label: 'Orders',
  //   items: [
  //     {
  //       routeLink: '/orders/sap_orders',
  //       label: 'SAP Orders',
  //     },
  //   ],
  // },
  // {
  //   routeLink: 'barcodes',
  //   icon: 'fal fa-list',
  //   label: 'Barcodes',
  //   items: [
  //     {
  //       routeLink: '/barcodes/barcode-orders',
  //       label: 'Barcode Orders',
  //     },
  //      {
  //       routeLink: '/barcodes/barcode-orders/add',
  //       label: 'Add  Barcode',
  //     },
  //   ],
  // },
 {
    routeLink: 'inbound',
    icon: 'fal fa-truck',
    label: 'Inbound',
    items: [
      {
        routeLink: '/inbound/preinbound',
        label: 'Preinbound',
      },
      {
        routeLink: '/inbound/preinbound/add',
        label: ' Add Preinbound ',
      },
    ],
  },

{
  routeLink: 'master',
  icon: 'fal fa-database',
  label: 'Master',
  items: [
    {
      routeLink: '/master/material',
      label: 'Material',
    },
    {
      routeLink: '/master/locations',
      label: 'Locations',
    }, 
    {
      routeLink: '/master/pallets',
      label: 'Pallets',
    },
      {
      routeLink: '/master/warehouse-layout',
      label: 'Warehouse Layout',
    },
  ],
},
  {
    routeLink: 'admin',
    icon: 'fal fa-lock',
    label: 'Admin',
    items: [
      {
        routeLink: '/users',
        label: 'Users',
      },
      {
        routeLink: '/admin/roles',
        label: 'Roles',
      },
      {
        routeLink: '/admin/assignRole',
        label: 'Assign Role',
      },
      {
        routeLink: '/admin/alleventlog',
        label: 'Event Log',
      },
    ],
  },
];