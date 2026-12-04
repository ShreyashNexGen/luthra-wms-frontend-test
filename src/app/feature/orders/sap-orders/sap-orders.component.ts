import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
// import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SapOrdersEditComponent } from './sap-orders-edit/sap-orders-edit.component';
import { SapOrdersAddComponent } from './sap-orders-add/sap-orders-add.component';
import { PaginationComponent } from 'src/app/pagination/pagination.component';
import { SapOrdersService } from '@core/services/auth/sap-orders.service';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import * as XLSX from 'xlsx';
// import * as FileSaver from 'file-saver';

@Component({
  selector: 'app-sap-orders',
  standalone: true,
    imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    // MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    PaginationComponent,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './sap-orders.component.html',
  styleUrls: ['./sap-orders.component.scss']
})

export class SapOrdersComponent implements OnInit {
  headerRow = [
    'company', 'plant', 'warehouse', 'mfrName', 'partNo', 'description',
    'itemType', 'baseUOM', 'createdBy', 'createdOn', 'action'
  ];

  filterRow = [
    'company-filter', 'plant-filter', 'warehouse-filter', 'mfrName-filter', 'partNo-filter', 'description-filter',
    'itemType-filter', 'baseUOM-filter', 'createdBy-filter', 'createdOn-filter', 'action-filter'
  ];

  displayedColumns = [
    'company', 'plant', 'warehouse', 'mfrName', 'partNo', 'description',
    'itemType', 'baseUOM', 'createdBy', 'createdOn', 'action'
  ];
   pageSizeOptions: number[] = [5, 10, 25]; // ✅ new
   pageSize = 10;
   selectedValue = '10'; // default value as string

  currentPage = 1;
  lastPage = 1;
  totalRecords = 0;
  originalData: any[] = [];
 
  //  All boolean varibales
  
  showFilters: boolean = false;

  filterValues: any = {
    company: '',
    plant: '',
    warehouse: '',
    mfrName: '',
    partNo: '',
    description: '',
    itemType: '',
    baseUOM: '',
    createdBy: '',
    createdOn: ''
  };

  tableColumns = [
  { key: 'company', label: 'Company' },
  { key: 'plant', label: 'Plant' },
  { key: 'warehouse', label: 'Warehouse' },
  { key: 'mfrName', label: 'Mfr Name' },
  { key: 'partNo', label: 'Part No' },
  { key: 'description', label: 'Description' },
  { key: 'itemType', label: 'Item Type' },
  { key: 'baseUOM', label: 'Base UOM' },
  { key: 'createdBy', label: 'Created By' }
];

dataSource = new MatTableDataSource<any>([]);
 

// @ViewChild(MatPaginator) paginator!: MatPaginator;
 @ViewChild(MatSort) sort!: MatSort;

constructor(private dialog: MatDialog,private sapOrdersService: SapOrdersService ) {} // ✅ step 2 (inject MatDialog)

ngOnInit() {
    this.fetchData();
  }

fetchData() {
  this.sapOrdersService.getAllOrders().subscribe({
    next: (data) => {
      this.originalData = data;
      this.totalRecords = data.length;
      this.lastPage = Math.ceil(this.totalRecords / this.pageSize);
      this.updatePaginatedData();
      this.dataSource.sort = this.sort;
    },
    error: (err) => {
      console.error('Failed to fetch SAP Orders:', err);
    }
  });
}

updatePaginatedData() {
  const startIndex = (this.currentPage - 1) * this.pageSize;
  const endIndex = startIndex + this.pageSize;
  this.dataSource.data = this.originalData.slice(startIndex, endIndex);
}
onPageChanged(page: number) {
  this.currentPage = page;
  this.updatePaginatedData();
}
  // ✅ handle dropdown page size change
onPageSizeChange(newSize: string) {
  this.pageSize = parseInt(newSize, 10);
  this.currentPage = 1; // reset to first page
  this.lastPage = Math.ceil(this.totalRecords / this.pageSize);
  this.updatePaginatedData();
}

applyFilter(event: Event, column: string) {
    const value = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.filterValues[column] = value;

    this.dataSource.filterPredicate = (data, filter) => {
      const filters = JSON.parse(filter);
      return Object.keys(filters).every(key =>
        data[key]?.toString().toLowerCase().includes(filters[key])
      );
    };

    this.dataSource.filter = JSON.stringify(this.filterValues);
  }

onEdit(row: any) {
    const dialogRef = this.dialog.open(SapOrdersEditComponent, {
      width: '600px',
      data: { ...row }
    });

   dialogRef.afterClosed().subscribe(updatedData => {
  if (updatedData) {
    updatedData.id = row.id; // ⬅️ Ensure _id is present
   
    this.sapOrdersService.updateOrder(row.id, updatedData).subscribe({
      next: () => {
        const index = this.originalData.findIndex(item => item.id === row.id);
        if (index !== -1) {
          this.originalData[index] = { ...updatedData }; // Update with ID retained
          this.updatePaginatedData();
        }
      }
    });
  }
});

  }
onAdd() {
  const dialogRef = this.dialog.open(SapOrdersAddComponent, {
    width: '600px',
    data: null
  });

  dialogRef.afterClosed().subscribe(result => {
    if (result?.type === 'add') {
    this.sapOrdersService.addOrder(result.data).subscribe({
    next: (createdOrder) => {
    this.originalData.unshift(createdOrder);
    this.totalRecords = this.originalData.length;
    this.lastPage = Math.ceil(this.totalRecords / this.pageSize);
    this.currentPage = 1;
    this.updatePaginatedData();
  }
});


    }
  });
}
exportToExcel(): void {
  const worksheet = XLSX.utils.json_to_sheet(this.dataSource.filteredData);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'SAP Orders');

  const excelBuffer: any = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array'
  });

  const data: Blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  // FileSaver.saveAs(data, `sap_orders_${new Date().toISOString()}.xlsx`);
}

}