import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PalletMasterComponent } from './pallet-master.component';

describe('PalletMasterComponent', () => {
  let component: PalletMasterComponent;
  let fixture: ComponentFixture<PalletMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PalletMasterComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PalletMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
