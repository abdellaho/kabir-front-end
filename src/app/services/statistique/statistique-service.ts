import { ENDPOINTS } from '@/config/endpoints';
import { getHeadersPDF } from '@/shared/classes/generic-methods';
import { StatistiquePrintRequest } from '@/shared/classes/requests/statistique-print-request';
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class StatistiqueService {
    constructor(private http: HttpClient) {}

    imprimer(request: StatistiquePrintRequest): Observable<any> {
        return this.http.post<any>(ENDPOINTS.STATISTIQUE.imprimer, request, { headers: getHeadersPDF(), responseType: 'blob' as 'json' });
    }
}
