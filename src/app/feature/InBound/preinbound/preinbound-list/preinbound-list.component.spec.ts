import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreinboundListComponent } from './preinbound-list.component';

describe('PreinboundListComponent', () => {
  let component: PreinboundListComponent;
  let fixture: ComponentFixture<PreinboundListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreinboundListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreinboundListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
