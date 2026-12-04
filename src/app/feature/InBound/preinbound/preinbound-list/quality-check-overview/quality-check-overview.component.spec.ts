import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QualityCheckOverviewComponent } from './quality-check-overview.component';

describe('QualityCheckOverviewComponent', () => {
  let component: QualityCheckOverviewComponent;
  let fixture: ComponentFixture<QualityCheckOverviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QualityCheckOverviewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QualityCheckOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
