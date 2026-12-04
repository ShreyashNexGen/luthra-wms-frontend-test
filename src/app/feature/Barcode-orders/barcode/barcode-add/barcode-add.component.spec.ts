import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarcodeAddComponent } from './barcode-add.component';

describe('BarcodeAddComponent', () => {
  let component: BarcodeAddComponent;
  let fixture: ComponentFixture<BarcodeAddComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarcodeAddComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BarcodeAddComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
