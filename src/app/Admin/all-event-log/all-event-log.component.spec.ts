import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AllEventLogComponent } from './all-event-log.component';

describe('AllEventLogComponent', () => {
  let component: AllEventLogComponent;
  let fixture: ComponentFixture<AllEventLogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
    imports: [AllEventLogComponent]
})
    .compileComponents();

    fixture = TestBed.createComponent(AllEventLogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
