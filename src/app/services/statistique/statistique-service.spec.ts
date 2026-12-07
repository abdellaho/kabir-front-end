import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ENDPOINTS } from '@/config/endpoints';
import { StatistiquePrintRequest } from '@/shared/classes/requests/statistique-print-request';
import { StatistiqueService } from './statistique-service';

describe('StatistiqueService', () => {
    let service: StatistiqueService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(StatistiqueService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('imprimer posts the statistics filter as a blob request', () => {
        const request: StatistiquePrintRequest = {
            type: 1,
            dateDebut: '2026-01-01',
            dateFin: '2026-12-31',
            repertoireId: 7
        };
        let received: unknown;

        service.imprimer(request).subscribe((data) => (received = data));

        const req = httpMock.expectOne(ENDPOINTS.STATISTIQUE.imprimer);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(request);
        expect(req.request.responseType).toBe('blob');
        expect(req.request.headers.get('Accept')).toBe('application/pdf');

        const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
        req.flush(blob);

        expect(received instanceof Blob).toBeTrue();
    });
});
