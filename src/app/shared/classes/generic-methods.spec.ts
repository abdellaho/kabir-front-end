import { areInTheSameDay } from '@/shared/classes/generic-methods';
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
