import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InitiatePutawayComponent } from './initiate-putaway.component';

describe('InitiatePutawayComponent', () => {
  let component: InitiatePutawayComponent;
  let fixture: ComponentFixture<InitiatePutawayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InitiatePutawayComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InitiatePutawayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
