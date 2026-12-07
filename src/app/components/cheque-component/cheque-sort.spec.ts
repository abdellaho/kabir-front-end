import { initObjectCheque } from '@/models/cheque';
import { sortChequeByEtatThenDate } from './cheque-component';

function cheque(etatcheque: boolean, dateCheque: Date, numero = 'C') {
    return { ...initObjectCheque(), etatcheque, dateCheque, numero };
}

describe('sortChequeByEtatThenDate', () => {
    it('puts non validated cheques (etatcheque = false) first', () => {
        const older = new Date(2026, 0, 1);
        const newer = new Date(2026, 11, 1);
        const list = [cheque(true, older), cheque(false, newer)];

        const sorted = sortChequeByEtatThenDate(list);

        expect(sorted.map((c) => c.etatcheque)).toEqual([false, true]);
    });

    it('sorts each group by dateCheque ascending', () => {
        const january = new Date(2026, 0, 10);
        const march = new Date(2026, 2, 10);
        const june = new Date(2026, 5, 10);
        const list = [cheque(false, june), cheque(false, january), cheque(false, march)];

        const sorted = sortChequeByEtatThenDate(list);

        expect(sorted.map((c) => c.dateCheque.getMonth())).toEqual([0, 2, 5]);
    });

    it('keeps the état order before the date order', () => {
        const january = new Date(2026, 0, 1);
        const december = new Date(2026, 11, 1);
        const list = [cheque(true, january), cheque(false, december), cheque(false, january)];

        const sorted = sortChequeByEtatThenDate(list);

        expect(sorted.map((c) => `${c.etatcheque}-${c.dateCheque.getMonth()}`)).toEqual(['false-0', 'false-11', 'true-0']);
    });

    it('breaks equal dates with the numero', () => {
        const date = new Date(2026, 0, 1);
        const list = [cheque(false, date, 'B'), cheque(false, date, 'A')];

        expect(sortChequeByEtatThenDate(list).map((c) => c.numero)).toEqual(['A', 'B']);
    });

    it('treats a missing date as the oldest and does not mutate the input', () => {
        const list = [cheque(false, new Date(2026, 5, 1)), cheque(false, null as unknown as Date)];
        const before = [...list];

        const sorted = sortChequeByEtatThenDate(list);

        expect(sorted[0].dateCheque).toBeNull();
        expect(list).toEqual(before);
    });

    it('returns an empty array for an empty list', () => {
        expect(sortChequeByEtatThenDate([])).toEqual([]);
    });
});
