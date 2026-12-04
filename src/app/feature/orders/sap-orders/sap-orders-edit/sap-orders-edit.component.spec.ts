import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SapOrdersEditComponent } from './sap-orders-edit.component';

describe('SapOrdersEditComponent', () => {
  let component: SapOrdersEditComponent;
  let fixture: ComponentFixture<SapOrdersEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SapOrdersEditComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SapOrdersEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
