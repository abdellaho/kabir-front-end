import { DetAchatFactureTVA, initObjectDetAchatFactureTVA } from '@/models/det-achat-facture-tva';
import { isTvaLigneValide, isTvaLigneVide, recalculerTva } from '@/shared/classes/tva-calculs';

function ligne(taux: number, mntHT: number): DetAchatFactureTVA {
    return { ...initObjectDetAchatFactureTVA(), taux, mntHT };
}

describe('tva-calculs', () => {
    it('computes mntTVA = taux * mntHT / 100 and mntTTC = mntHT + mntTVA', () => {
        const det = ligne(20, 100);
        recalculerTva(det);
        expect(det.mntTVA).toBe(20);
        expect(det.mntTTC).toBe(120);
    });

    it('treats null amounts as zero when recalculating', () => {
        const det = ligne(null as unknown as number, null as unknown as number);
        recalculerTva(det);
        expect(det.mntTVA).toBe(0);
        expect(det.mntTTC).toBe(0);
    });

    it('accepts taux 0 and 100, rejects 101 and a null/zero mntHT', () => {
        expect(isTvaLigneValide(ligne(0, 100))).toBeTrue();
        expect(isTvaLigneValide(ligne(100, 100))).toBeTrue();
        expect(isTvaLigneValide(ligne(101, 100))).toBeFalse();
        expect(isTvaLigneValide(ligne(20, null as unknown as number))).toBeFalse();
        expect(isTvaLigneValide(ligne(20, 0))).toBeFalse();
    });

    it('detects an all-zero line only', () => {
        expect(isTvaLigneVide(initObjectDetAchatFactureTVA())).toBeTrue();
        expect(isTvaLigneVide(ligne(0, 0))).toBeTrue();
        expect(isTvaLigneVide(ligne(20, 0))).toBeFalse();
        expect(isTvaLigneVide(ligne(0, 100))).toBeFalse();
    });
});
