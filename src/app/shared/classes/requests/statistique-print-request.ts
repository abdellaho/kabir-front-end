/**
 * Request of the legacy Statistiques page (POST /statistique/imprimer).
 * `type` mirrors `StatistiqueActionBeans.typeEtat`:
 * 1 = Statistique Livraison, 0 = Statistique Facture.
 * Dates must be sent as `yyyy-MM-dd` strings (backend `LocalDate`) and are
 * only applied by the backend when both are present.
 * `repertoireId` is optional (0/null = all clients).
 */
export interface StatistiquePrintRequest {
    type: number;
    dateDebut: string | null;
    dateFin: string | null;
    repertoireId: number | null;
}

export function initObjectStatistiquePrintRequest(): StatistiquePrintRequest {
    return {
        type: 0,
        dateDebut: null,
        dateFin: null,
        repertoireId: null
    };
}
