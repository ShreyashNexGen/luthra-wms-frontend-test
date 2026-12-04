import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialDeleteConfirmComponent } from './material-delete-confirm.component';

describe('MaterialDeleteConfirmComponent', () => {
  let component: MaterialDeleteConfirmComponent;
  let fixture: ComponentFixture<MaterialDeleteConfirmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialDeleteConfirmComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialDeleteConfirmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
