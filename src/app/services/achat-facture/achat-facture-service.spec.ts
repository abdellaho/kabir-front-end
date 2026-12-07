import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ENDPOINTS } from '@/config/endpoints';
import { initCommonSearchModel } from '@/search/common-search-model';
import { AchatFactureService } from './achat-facture-service';

describe('AchatFactureService', () => {
  let service: AchatFactureService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AchatFactureService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('imprimerStatistique posts the filter as a blob request', () => {
    const search = initCommonSearchModel();
    search.searchByDate = true;
    let received: unknown;

    service.imprimerStatistique(search).subscribe((data) => (received = data));

    const req = httpMock.expectOne(ENDPOINTS.ACHAT_FACTURE.imprimerStatistique);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(search);
    expect(req.request.responseType).toBe('blob');
    expect(req.request.headers.get('Accept')).toBe('application/pdf');

    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    req.flush(blob);

    expect(received instanceof Blob).toBeTrue();
  });
});
