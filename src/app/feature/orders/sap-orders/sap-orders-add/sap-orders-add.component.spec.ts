import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SapOrdersAddComponent } from './sap-orders-add.component';

describe('SapOrdersAddComponent', () => {
  let component: SapOrdersAddComponent;
  let fixture: ComponentFixture<SapOrdersAddComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SapOrdersAddComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SapOrdersAddComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
