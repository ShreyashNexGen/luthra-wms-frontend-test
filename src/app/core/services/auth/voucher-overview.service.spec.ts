import { TestBed } from '@angular/core/testing';

import { VoucherOverviewService } from './voucher-overview.service';

describe('VoucherOverviewService', () => {
  let service: VoucherOverviewService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VoucherOverviewService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
