import { FormControl, FormGroup } from '@angular/forms';

import { calculerBeneficeLigne, calculerRemiseMax1, areInTheSameDay, estRemiseHorsPlage, mapNumChequeFields, normaliserPourcentage, parseRemiseTexte, truncateMontant } from '@/shared/classes/generic-methods';
import { initObjectLivraison } from '@/models/livraison';
import { initRole, Role } from '@/shared/classes/role';

function roleWith(overrides: Partial<Role>): Role {
    return { ...initRole(), ...overrides };
}

/** Local timestamp, so the comparison never depends on the machine timezone. */
function localDate(dayOffset: number, hour: number): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, 0, 0, 0);
}

describe('areInTheSameDay', () => {
    it('returns true for an admin without inspecting the dates', () => {
        expect(areInTheSameDay(roleWith({ isAdmin: true }), 'not-a-date', new Date(), false)).toBeTrue();
    });

    it('returns true for a gerant when includeGerant is true', () => {
        expect(areInTheSameDay(roleWith({ isGerant: true }), 'not-a-date', new Date(), true)).toBeTrue();
    });

    it('applies the same-day rule to a gerant when includeGerant is false', () => {
        expect(areInTheSameDay(roleWith({ isGerant: true }), localDate(-1, 12).toISOString(), new Date(), false)).toBeFalse();
    });

    it('compares an ISO string from the API against today', () => {
        expect(areInTheSameDay(roleWith({}), localDate(0, 12).toISOString(), new Date(), false)).toBeTrue();
    });

    it('rejects an ISO string from a previous day', () => {
        expect(areInTheSameDay(roleWith({}), localDate(-1, 12).toISOString(), new Date(), false)).toBeFalse();
    });

    it('compares two ISO strings', () => {
        const today = localDate(0, 12).toISOString();
        expect(areInTheSameDay(roleWith({}), today, today, false)).toBeTrue();
    });

    it('still compares two Date objects', () => {
        expect(areInTheSameDay(roleWith({}), localDate(0, 12), new Date(), false)).toBeTrue();
    });

    it('returns false for a null or undefined date', () => {
        expect(areInTheSameDay(roleWith({}), null, new Date(), false)).toBeFalse();
        expect(areInTheSameDay(roleWith({}), undefined, new Date(), false)).toBeFalse();
        expect(areInTheSameDay(roleWith({}), localDate(0, 12), null, false)).toBeFalse();
    });

    it('returns false for an unparseable value instead of throwing', () => {
        expect(() => areInTheSameDay(roleWith({}), 'not-a-date', new Date(), false)).not.toThrow();
        expect(areInTheSameDay(roleWith({}), 'not-a-date', new Date(), false)).toBeFalse();
    });
});

describe('calculerRemiseMax1', () => {
    it('computes the remise allowance from pvttc and the first minimum price', () => {
        expect(calculerRemiseMax1(20, 16)).toBe(20);
        expect(calculerRemiseMax1(100, 85)).toBe(15);
    });

    it('returns 0 when either value is null, zero or negative', () => {
        expect(calculerRemiseMax1(20, null)).toBe(0);
        expect(calculerRemiseMax1(null, 16)).toBe(0);
        expect(calculerRemiseMax1(20, 0)).toBe(0);
        expect(calculerRemiseMax1(0, 16)).toBe(0);
        expect(calculerRemiseMax1(-20, 16)).toBe(0);
        expect(calculerRemiseMax1(20, -16)).toBe(0);
    });

    it('clamps a minimum price above pvttc to 0', () => {
        expect(calculerRemiseMax1(60, 80)).toBe(0);
    });
});

describe('mapNumChequeFields', () => {
    it('maps all four numCheque controls onto the livraison', () => {
        const formGroup = new FormGroup({
            numCheque: new FormControl('CHQ-1'),
            numCheque2: new FormControl('CHQ-2'),
            numCheque3: new FormControl('CHQ-3'),
            numCheque4: new FormControl('CHQ-4')
        });
        const livraison = initObjectLivraison();

        expect(mapNumChequeFields(formGroup, livraison)).toBe(livraison);
        expect(livraison.numCheque).toBe('CHQ-1');
        expect(livraison.numCheque2).toBe('CHQ-2');
        expect(livraison.numCheque3).toBe('CHQ-3');
        expect(livraison.numCheque4).toBe('CHQ-4');
    });
});

describe('truncateMontant', () => {
    it('drops the decimal part instead of rounding', () => {
        expect(truncateMontant(665.56)).toBe(665);
        expect(truncateMontant(0.86)).toBe(0);
        expect(truncateMontant(-120.5)).toBe(-120);
    });

    it('keeps whole numbers unchanged', () => {
        expect(truncateMontant(665)).toBe(665);
        expect(truncateMontant(0)).toBe(0);
    });

    it('returns 0 for null, undefined and non-finite values', () => {
        expect(truncateMontant(null)).toBe(0);
        expect(truncateMontant(undefined)).toBe(0);
        expect(truncateMontant(NaN)).toBe(0);
    });
});

describe('parseRemiseTexte', () => {
    it('parses a plain or comma decimal remise', () => {
        expect(parseRemiseTexte('45.5')).toBe(45.5);
        expect(parseRemiseTexte('45,5')).toBe(45.5);
        expect(parseRemiseTexte(' 100 ')).toBe(100);
    });

    it('returns null for an empty, missing or non-finite value', () => {
        expect(parseRemiseTexte('')).toBeNull();
        expect(parseRemiseTexte('   ')).toBeNull();
        expect(parseRemiseTexte(null)).toBeNull();
        expect(parseRemiseTexte(undefined)).toBeNull();
        expect(parseRemiseTexte('abc')).toBeNull();
    });
});

describe('estRemiseHorsPlage', () => {
    it('flags values below 0 or above 100', () => {
        expect(estRemiseHorsPlage(-5)).toBeTrue();
        expect(estRemiseHorsPlage(111)).toBeTrue();
    });

    it('accepts boundary and in-range values', () => {
        expect(estRemiseHorsPlage(0)).toBeFalse();
        expect(estRemiseHorsPlage(100)).toBeFalse();
        expect(estRemiseHorsPlage(45.5)).toBeFalse();
    });

    it('accepts null and undefined', () => {
        expect(estRemiseHorsPlage(null)).toBeFalse();
        expect(estRemiseHorsPlage(undefined)).toBeFalse();
    });

    it('normalises the etablissement percentages to 0..100 with 2 decimals', () => {
        expect(normaliserPourcentage(null)).toBe(0);
        expect(normaliserPourcentage(undefined)).toBe(0);
        expect(normaliserPourcentage(NaN)).toBe(0);
        expect(normaliserPourcentage(-5)).toBe(0);
        expect(normaliserPourcentage(150)).toBe(100);
        expect(normaliserPourcentage(42.5)).toBe(42.5);
        expect(normaliserPourcentage(12.346)).toBe(12.35);
    });

    it('computes a line benefit with the cost percentage', () => {
        // 100 - (2 * 20) - (2 * 20 * 10%) = 100 - 40 - 4
        expect(calculerBeneficeLigne(100, 2, 20, 10)).toBe(56);
        // no percentage -> the plain margin
        expect(calculerBeneficeLigne(100, 2, 20, 0)).toBe(60);
        // missing values contribute nothing
        expect(calculerBeneficeLigne(null, 2, 20, 10)).toBe(-44);
        expect(calculerBeneficeLigne(100, 0, 20, 10)).toBe(100);
        expect(calculerBeneficeLigne(100, 2, null, 10)).toBe(100);
        expect(calculerBeneficeLigne(100, 2, 20, null)).toBe(60);
    });
});
