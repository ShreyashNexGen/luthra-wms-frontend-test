import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreinboundAddComponent } from './preinbound-add.component';

describe('PreinboundAddComponent', () => {
  let component: PreinboundAddComponent;
  let fixture: ComponentFixture<PreinboundAddComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreinboundAddComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreinboundAddComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
