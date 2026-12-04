import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MatInfoDialogComponent } from './mat-info-dialog.component';

describe('MatInfoDialogComponent', () => {
  let component: MatInfoDialogComponent;
  let fixture: ComponentFixture<MatInfoDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MatInfoDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MatInfoDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
