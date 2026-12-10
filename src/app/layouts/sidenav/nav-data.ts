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
        icon: 'fal fa-clipboard-list',
        label: 'Preinbound',
      },
      {
        routeLink: '/inbound/preinbound/add',
        icon: 'fal fa-plus-square',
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
      icon: 'fal fa-cubes',
      label: 'Material',
    },
    {
      routeLink: '/master/locations',
      icon: 'fal fa-map-marker-alt',
      label: 'Locations',
    }, 
    {
      routeLink: '/master/pallets',
      icon: 'fal fa-layer-group',
      label: 'Pallets',
    },
      {
      routeLink: '/master/warehouse-layout',
      icon: 'fal fa-warehouse',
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
        icon: 'fal fa-users',
        label: 'Users',
      },
      {
        routeLink: '/admin/roles',
        icon: 'fal fa-user-shield',
        label: 'Roles',
      },
      {
        routeLink: '/admin/assignRole',
        icon: 'fal fa-user-tag',
        label: 'Assign Role',
      },
      {
        routeLink: '/admin/alleventlog',
        icon: 'fal fa-history',
        label: 'Event Log',
      },
      {
        routeLink: 'admin/master',
        icon: 'fal fa-table',
        label: 'Master Table',
        items: [
          {
            routeLink: '/admin/master/quality-check-users',
            icon: 'fal fa-user-check',
            label: 'Quality Check User',
          },
        ],
      },
    ],
  },
];