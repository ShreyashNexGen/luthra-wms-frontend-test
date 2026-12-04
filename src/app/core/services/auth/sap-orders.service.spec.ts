import { TestBed } from '@angular/core/testing';

import { SapOrdersService } from './sap-orders.service';

describe('SapOrdersService', () => {
  let service: SapOrdersService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SapOrdersService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
