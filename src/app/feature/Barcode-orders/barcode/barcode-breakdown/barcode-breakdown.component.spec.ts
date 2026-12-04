import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarcodeBreakdownComponent } from './barcode-breakdown.component';

describe('BarcodeBreakdownComponent', () => {
  let component: BarcodeBreakdownComponent;
  let fixture: ComponentFixture<BarcodeBreakdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarcodeBreakdownComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BarcodeBreakdownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
