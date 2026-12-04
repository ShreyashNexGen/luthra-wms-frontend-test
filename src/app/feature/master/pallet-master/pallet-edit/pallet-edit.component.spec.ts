import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PalletEditComponent } from './pallet-edit.component';

describe('PalletEditComponent', () => {
  let component: PalletEditComponent;
  let fixture: ComponentFixture<PalletEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PalletEditComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PalletEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
