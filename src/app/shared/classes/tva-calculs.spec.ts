import { DetAchatFactureTVA, initObjectDetAchatFactureTVA } from '@/models/det-achat-facture-tva';
import { isTvaLigneValide, isTvaLigneVide, recalculerTva, recalculerTvaDepuisMntTVA, sommeChamp, sommeTva } from '@/shared/classes/tva-calculs';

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

    it('keeps a manually edited mntTVA and only recomputes mntTTC', () => {
        const det = { ...initObjectDetAchatFactureTVA(), taux: 20, mntHT: 100, mntTVA: 35 };
        recalculerTvaDepuisMntTVA(det);
        expect(det.taux).toBe(20);
        expect(det.mntTVA).toBe(35);
        expect(det.mntTTC).toBe(135);
    });

    it('treats null mntTVA/mntHT as zero when recomputing from mntTVA', () => {
        const det = { ...initObjectDetAchatFactureTVA(), mntHT: null as unknown as number, mntTVA: null as unknown as number };
        recalculerTvaDepuisMntTVA(det);
        expect(det.mntTTC).toBe(0);
    });

    it('sums a TVA column while excluding the draft row', () => {
        const draft = ligne(20, 100);
        draft.mntTVA = 20;
        draft.mntTTC = 120;
        const saved = { ...initObjectDetAchatFactureTVA(), taux: 10, mntHT: 50, mntTVA: 5, mntTTC: 55 };
        const list = [saved, draft];
        expect(sommeTva(list, draft, 'mntTVA')).toBe(5);
        expect(sommeTva(list, draft, 'mntTTC')).toBe(55);
        expect(sommeTva(list, null, 'mntTTC')).toBe(175);
    });

    it('sums a numeric field over a list', () => {
        const rows = [{ montant: 10 }, { montant: 2.5 }, { montant: null as unknown as number }];
        expect(sommeChamp(rows, 'montant')).toBe(12.5);
        expect(sommeChamp([], 'montant')).toBe(0);
    });
});
