import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ENDPOINTS } from '@/config/endpoints';
import { BonSortiePrintRequest } from '@/shared/classes/requests/bon-sortie-print-request';
import { BonSortieService } from './bon-sortie-service';

describe('BonSortieService', () => {
  let service: BonSortieService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(BonSortieService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('imprimerEtat posts the Consulter filter as a blob request', () => {
    const request: BonSortiePrintRequest = {
      dateDebut: '2026-11-01',
      dateFin: '2026-11-21',
      personnelId: 7,
      stockId: -1
    };
    let received: unknown;
    service.imprimerEtat(request).subscribe((data) => (received = data));

    const req = httpMock.expectOne(ENDPOINTS.BON_SORTIE.imprimerEtat);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    expect(req.request.responseType).toBe('blob');
    expect(req.request.headers.get('Accept')).toBe('application/pdf');

    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    req.flush(blob);

    expect(received instanceof Blob).toBeTrue();
  });
});
