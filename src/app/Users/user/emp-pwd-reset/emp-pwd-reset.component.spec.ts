import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmpPwdResetComponent } from './emp-pwd-reset.component';

describe('EmpPwdResetComponent', () => {
  let component: EmpPwdResetComponent;
  let fixture: ComponentFixture<EmpPwdResetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
    imports: [EmpPwdResetComponent]
})
    .compileComponents();

    fixture = TestBed.createComponent(EmpPwdResetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
