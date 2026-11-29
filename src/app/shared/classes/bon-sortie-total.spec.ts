import { calculerTotalBonSortie } from '@/shared/classes/bon-sortie-total';
import { DetailBonSortie, initObjectDetailBonSortie } from '@/models/detail-bon-sortie';

function detail(qteSortie: number, mntProduit: number): DetailBonSortie {
    return { ...initObjectDetailBonSortie(), qteSortie, mntProduit };
}

describe('calculerTotalBonSortie', () => {
    it('sums qteSortie * mntProduit over all detail lines', () => {
        expect(calculerTotalBonSortie([detail(2, 100), detail(3, 50)])).toBe(350);
    });

    it('returns 0 for an empty detail list', () => {
        expect(calculerTotalBonSortie([])).toBe(0);
    });

    it('ignores zero or missing quantity/unit price without producing NaN', () => {
        const details: DetailBonSortie[] = [
            detail(0, 100),
            detail(2, 0),
            detail(undefined as unknown as number, 100),
            detail(2, undefined as unknown as number)
        ];
        expect(calculerTotalBonSortie(details)).toBe(0);
    });
});
