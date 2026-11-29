import { BonSortie, initObjectBonSortie } from '@/models/bon-sortie';
import { sortBonSortieByDateDesc } from './bon-sortie-component';

function bonSortie(codeSortie: string, dateOperation: Date | null): BonSortie {
    return { ...initObjectBonSortie(), codeSortie, dateOperation: dateOperation as Date };
}

describe('sortBonSortieByDateDesc', () => {
    it('sorts by dateOperation descending without mutating the input', () => {
        const list = [bonSortie('A001', new Date('2026-01-01')), bonSortie('A002', new Date('2026-03-01')), bonSortie('A003', new Date('2026-02-01'))];
        const sorted = sortBonSortieByDateDesc(list);
        expect(sorted.map((item) => item.codeSortie)).toEqual(['A002', 'A003', 'A001']);
        expect(list[0].codeSortie).toBe('A001');
    });

    it('breaks equal-date ties by codeSortie descending', () => {
        const list = [bonSortie('A001', new Date('2026-01-01')), bonSortie('A003', new Date('2026-01-01')), bonSortie('A002', new Date('2026-01-01'))];
        expect(sortBonSortieByDateDesc(list).map((item) => item.codeSortie)).toEqual(['A003', 'A002', 'A001']);
    });

    it('tolerates null dates', () => {
        const list = [bonSortie('A001', null), bonSortie('A002', new Date('2026-01-01'))];
        expect(sortBonSortieByDateDesc(list).map((item) => item.codeSortie)).toEqual(['A002', 'A001']);
    });
});
