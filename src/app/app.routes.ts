import { Routes } from '@angular/router';
import {
  LoginGuard,
  NotLoginGuard,
  AdminGuard,
  NotadminGuard
} from './core/guards';

// Layouts
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { ErrorLayoutComponent } from './layouts/error-layout/error-layout.component';
import { InitiatePutawayComponent } from './feature/InBound/preinbound/preinbound-list/initiate-putaway/initiate-putaway.component';
// Dashboard & Users
import { DashboardComponent } from './dashboard/dashboard.component';
import { UsersComponent } from './Users/user/user.component';

// Orders & Barcode Imports
import { SapOrdersComponent } from './feature/orders/sap-orders/sap-orders.component';
import { BarcodeComponent } from './feature/Barcode-orders/barcode/barcode.component';
import { BarcodeBreakdownComponent } from './feature/Barcode-orders/barcode/barcode-breakdown/barcode-breakdown.component';
// import { MatDetailComponent } from './feature/Barcode-orders/barcode/mat-detail/mat-detail.component';

// Master
import { MaterialComponent } from './feature/master/material/material.component';

// Admin
import { RoleAndPermissionComponent } from './Admin/role-and-permission/role-and-permission.component';
import { AssignRoleComponent } from './Admin/assign-role/assign-role.component';
import { AllEventLogComponent } from './Admin/all-event-log/all-event-log.component';
import { AddRoleComponent } from './Admin/role-and-permission/add-role/add-role.component';
import { UpdateRoleComponent } from './Admin/role-and-permission/update-role/update-role.component';
import { ChangeRoleComponent } from './Admin/assign-role/change-role/change-role.component';
import { QualityCheckUsersComponent } from './Admin/master-table/quality-check-users/quality-check-users.component';
import { BarcodeAddComponent } from './feature/Barcode-orders/barcode/barcode-add/barcode-add.component';
import { BarcodeEditPageComponent } from './feature/Barcode-orders/barcode/barcode-edit-page/barcode-edit-page.component';
import { LocationMasterComponent } from './feature/master/location-master/location-master.component';
import { LocationEditComponent } from './feature/master/location-master/location-edit/location-edit.component';
import { PalletMasterComponent } from './feature/master/pallet-master/pallet-master.component';
import { PalletEditComponent } from './feature/master/pallet-master/pallet-edit/pallet-edit.component';
import { Warehouse2dLayoutComponent } from './feature/master/location-master/warehouse-layout/warehouse-layout.component';
import { PreinboundListComponent } from './feature/InBound/preinbound/preinbound-list/preinbound-list.component';
import { PreinboundAddComponent } from './feature/InBound/preinbound/preinbound-add/preinbound-add.component';
import { PreinboundEditComponent } from './feature/InBound/preinbound/preinbound-edit/preinbound-edit.component';
import { VoucherOverviewComponent } from './feature/InBound/preinbound/preinbound-list/voucher-overview/voucher-overview.component';
import { PutawayEditComponent } from './feature/InBound/preinbound/preinbound-list/putaway-edit/putaway-edit.component';
import { MaterialEditComponent } from './feature/master/material/material-edit/material-edit.component';
import { MaterialAddComponent } from './feature/master/material/material-add/material-add.component';
import { MaterialViewComponent } from './feature/master/material/material-view/material-view.component';
import { QualityCheckOverviewComponent } from './feature/InBound/preinbound/preinbound-list/quality-check-overview/quality-check-overview.component';
// Guard aliases for readability
const AUTH_GUARDS = [NotLoginGuard];
const LOGGED_IN_GUARDS = [LoginGuard];
const ADMIN_GUARDS = [AdminGuard];

export const appRoutes: Routes = [

  // ── Auth ────────────────────────────────────────────────────────────────────
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: AUTH_GUARDS,
    canLoad: AUTH_GUARDS,
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },

  // ── Error ───────────────────────────────────────────────────────────────────
  {
    path: 'error',
    component: ErrorLayoutComponent,
    loadChildren: () => import('./error-pages/error-pages.module').then(m => m.ErrorPagesModule)
  },

  // ── Main (authenticated) ─────────────────────────────────────────────────────
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: LOGGED_IN_GUARDS,
    canLoad: LOGGED_IN_GUARDS,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'users',     component: UsersComponent },
    ]
  },

  // ── Orders (Updated with Barcode Routes) ─────────────────────────────────────
  {
    path: 'orders',
    component: MainLayoutComponent,
    canActivate: LOGGED_IN_GUARDS,
    canLoad: LOGGED_IN_GUARDS,
    children: [
      { path: 'sap_orders', component: SapOrdersComponent },
      
      // Barcode Management
      { path: 'barcode', component: BarcodeComponent },
      { path: 'barcode/:id/breakdown', component: BarcodeBreakdownComponent },
      // { path: 'barcode/:id/breakdown/mat/:matId', component: MatDetailComponent },
      
    ]
  },
 {
    path: 'barcodes',
    component: MainLayoutComponent,
    canActivate: LOGGED_IN_GUARDS,
    canLoad: LOGGED_IN_GUARDS,
    children: [
     
      
      // Barcode Management barcodes/barcode-orders
      { path: 'barcode-orders', component: BarcodeComponent },
      { path: 'barcode-orders/:barcodeId/breakdown', component: BarcodeBreakdownComponent },
      { path: 'barcode-orders/add', component: BarcodeAddComponent }, 
      { path: 'barcode-orders/:barcodeId/edit', component: BarcodeEditPageComponent },
      // { path: 'barcode-orders/:barcodeId/breakdown/mat/:matId', component: MatDetailComponent },
    
    ]
  },
  // ── Inbound ───────────────────────────────────────────────────────────────
// ── Inbound ───────────────────────────────────────────────────────────────
  {
    path: 'inbound',
    component: MainLayoutComponent,
    canActivate: LOGGED_IN_GUARDS,
    canLoad: LOGGED_IN_GUARDS,
    children: [
      { path: 'preinbound',                             component: PreinboundListComponent },
      { path: 'preinbound/add',                         component: PreinboundAddComponent  },
      { path: 'preinbound/:id/edit',                    component: PreinboundEditComponent },
      
      // Existing Route Context Mapping
      { path: 'preinbound/:voucherId/voucher-overview', component: VoucherOverviewComponent },
      { path: 'preinbound/:voucherId/quality-check', component: QualityCheckOverviewComponent },
      // Existing Cross-Voucher Cart Workspace Mapping
      { path: 'initiate-putaway',                       component: InitiatePutawayComponent },
      { path: 'putaway/:id/edit',                       component: PutawayEditComponent },
      
     
      { path: 'putaway-overview/:voucherId',            component: VoucherOverviewComponent },
    ],
  },
  // ── Master ───────────────────────────────────────────────────────────────────
  {
    path: 'master',
    component: MainLayoutComponent,
    canActivate: LOGGED_IN_GUARDS,
    canLoad: LOGGED_IN_GUARDS,
    children: [
      {
  path: 'material',      component: MaterialComponent      },
{ path: 'material/add', component: MaterialAddComponent   },
{ path: 'material/:id/edit', component: MaterialEditComponent },
{ path: 'material/:id/view',   component: MaterialViewComponent  },
       { path: 'locations', component: LocationMasterComponent },
       { path: 'locations/:id/edit', component: LocationEditComponent },
       { path: 'warehouse-layout', component: Warehouse2dLayoutComponent },
       { path: 'pallets',            component: PalletMasterComponent     },
       { path: 'pallets/add',        component: PalletEditComponent       },
       { path: 'pallets/:id/edit',   component: PalletEditComponent       },
    ]
  },

  // ── Admin ────────────────────────────────────────────────────────────────────
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: ADMIN_GUARDS,
    canLoad: ADMIN_GUARDS,
    children: [
      { path: 'roles',            component: RoleAndPermissionComponent },
      { path: 'assignRole',       component: AssignRoleComponent },
      { path: 'alleventlog',      component: AllEventLogComponent },
      { path: 'addRole',          component: AddRoleComponent },
      { path: 'updateRole/:id',   component: UpdateRoleComponent },
      { path: 'changeRole/:id',   component: ChangeRoleComponent },
      { path: 'master/quality-check-users', component: QualityCheckUsersComponent },
    ]
  },

  // ── Wildcard ─────────────────────────────────────────────────────────────────
  { path: '**', redirectTo: 'error' }

];
