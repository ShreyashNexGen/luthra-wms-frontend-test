import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarcodeEditPageComponent } from './barcode-edit-page.component';

describe('BarcodeEditPageComponent', () => {
  let component: BarcodeEditPageComponent;
  let fixture: ComponentFixture<BarcodeEditPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarcodeEditPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BarcodeEditPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
