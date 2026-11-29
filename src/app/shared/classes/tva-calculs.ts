import { DetAchatFactureTVA } from '@/models/det-achat-facture-tva';

export function recalculerTva(det: DetAchatFactureTVA): void {
    const taux = det.taux || 0;
    const mntHT = det.mntHT || 0;
    det.mntTVA = taux * mntHT / 100;
    det.mntTTC = det.mntTVA + mntHT;
}

export function isTvaLigneValide(det: DetAchatFactureTVA): boolean {
    return det.mntHT > 0 && det.taux >= 0 && det.taux <= 100;
}

export function isTvaLigneVide(det: DetAchatFactureTVA): boolean {
    return !det.taux && !det.mntHT && !det.mntTVA && !det.mntTTC;
}
