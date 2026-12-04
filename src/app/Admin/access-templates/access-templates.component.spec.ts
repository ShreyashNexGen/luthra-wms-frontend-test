import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccessTemplatesComponent } from './access-templates.component';

describe('AccessTemplatesComponent', () => {
  let component: AccessTemplatesComponent;
  let fixture: ComponentFixture<AccessTemplatesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
    imports: [AccessTemplatesComponent]
})
    .compileComponents();

    fixture = TestBed.createComponent(AccessTemplatesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
