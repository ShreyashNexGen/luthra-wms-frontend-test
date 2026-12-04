import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SapOrdersComponent } from './sap-orders.component';

describe('SapOrdersComponent', () => {
  let component: SapOrdersComponent;
  let fixture: ComponentFixture<SapOrdersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SapOrdersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SapOrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
