/**
 * Request of the bon de sortie "Consulter" etats (POST /bon-sortie/imprimer/etat).
 * `stockId` selects the mode: 0 = resume par produit, -1 = all products detailed,
 * > 0 = one product detailed. Dates are `yyyy-MM-dd` strings or null (fallback
 * to the last 365 days on the backend).
 */
export interface BonSortiePrintRequest {
    dateDebut: string | null;
    dateFin: string | null;
    personnelId: number;
    stockId: number;
}
