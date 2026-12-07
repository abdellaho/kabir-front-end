import { DetAchatFactureTVA } from '@/models/det-achat-facture-tva';

export function recalculerTva(det: DetAchatFactureTVA): void {
    const taux = det.taux || 0;
    const mntHT = det.mntHT || 0;
    det.mntTVA = taux * mntHT / 100;
    det.mntTTC = det.mntTVA + mntHT;
}

/**
 * Keeps a manually edited mntTVA: only the TTC total is recalculated, the taux
 * stays exactly as the user left it (the row can then differ from taux * mntHT / 100).
 */
export function recalculerTvaDepuisMntTVA(det: DetAchatFactureTVA): void {
    det.mntTTC = (det.mntHT || 0) + (det.mntTVA || 0);
}

/** Sum of one TVA amount column, ignoring the row currently being edited. */
export function sommeTva(dets: DetAchatFactureTVA[], draft: DetAchatFactureTVA | null, champ: 'mntTVA' | 'mntTTC'): number {
    return (dets || [])
        .filter((det) => det !== draft)
        .reduce((total, det) => total + (Number(det[champ]) || 0), 0);
}

/** Sum of one numeric field over any list (detail / simple tables footers). */
export function sommeChamp<T>(list: T[], champ: keyof T): number {
    return (list || []).reduce((total, item) => total + (Number(item[champ]) || 0), 0);
}

export function isTvaLigneValide(det: DetAchatFactureTVA): boolean {
    return det.mntHT > 0 && det.taux >= 0 && det.taux <= 100;
}

export function isTvaLigneVide(det: DetAchatFactureTVA): boolean {
    return !det.taux && !det.mntHT && !det.mntTVA && !det.mntTTC;
}
