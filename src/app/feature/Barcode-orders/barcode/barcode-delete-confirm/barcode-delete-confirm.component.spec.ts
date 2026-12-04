import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarcodeDeleteConfirmComponent } from './barcode-delete-confirm.component';

describe('BarcodeDeleteConfirmComponent', () => {
  let component: BarcodeDeleteConfirmComponent;
  let fixture: ComponentFixture<BarcodeDeleteConfirmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarcodeDeleteConfirmComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BarcodeDeleteConfirmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
