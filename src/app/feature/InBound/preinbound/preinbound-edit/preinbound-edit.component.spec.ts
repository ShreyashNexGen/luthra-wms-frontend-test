import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreinboundEditComponent } from './preinbound-edit.component';

describe('PreinboundEditComponent', () => {
  let component: PreinboundEditComponent;
  let fixture: ComponentFixture<PreinboundEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreinboundEditComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreinboundEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
