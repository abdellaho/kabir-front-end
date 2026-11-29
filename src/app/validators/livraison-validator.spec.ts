import { FormControl, FormGroup } from '@angular/forms';

import { LivraisonValidator } from '@/validators/livraison-validator';

describe('LivraisonValidator', () => {
    it('accepts a negative total balanced by a negative payment', () => {
        const formGroup = new FormGroup(
            {
                personnelId: new FormControl(1),
                repertoireId: new FormControl(1),
                dateBl: new FormControl(new Date(2026, 0, 1)),
                mantantBL: new FormControl(-120),
                typeReglment: new FormControl(0),
                mntReglement: new FormControl(-120),
                dateReglement: new FormControl(new Date(2026, 0, 2)),
                numCheque: new FormControl('')
            },
            { validators: LivraisonValidator({ getListDetLivraison: () => [{ montantProduit: -120 }] as any[] }) }
        );

        expect(formGroup.errors?.['totalMntReglementNotEqualMantantBL']).toBeUndefined();
    });

    function initFormGroupWithDetails(payment: number): FormGroup {
        return new FormGroup(
            {
                personnelId: new FormControl(1),
                repertoireId: new FormControl(1),
                dateBl: new FormControl(new Date(2026, 0, 1)),
                mantantBL: new FormControl(665.56),
                typeReglment: new FormControl(0),
                mntReglement: new FormControl(payment),
                dateReglement: new FormControl(new Date(2026, 0, 2)),
                numCheque: new FormControl('')
            },
            { validators: LivraisonValidator({ getListDetLivraison: () => [{ montantProduit: 665.56 }] as any[] }) }
        );
    }

    it('accepts a payment equal to the truncated total (665.56 details, 665.00 payment)', () => {
        expect(initFormGroupWithDetails(665).errors?.['totalMntReglementNotEqualMantantBL']).toBeUndefined();
    });

    it('accepts a payment equal to the exact detail total on an old row', () => {
        expect(initFormGroupWithDetails(665.56).errors?.['totalMntReglementNotEqualMantantBL']).toBeUndefined();
    });

    it('rejects an in-between payment (665.50)', () => {
        expect(initFormGroupWithDetails(665.5).errors?.['totalMntReglementNotEqualMantantBL']).toBeTrue();
    });

    it('rejects an in-between payment (665.99)', () => {
        expect(initFormGroupWithDetails(665.99).errors?.['totalMntReglementNotEqualMantantBL']).toBeTrue();
    });

    it('rejects a rounded-up payment (666.00)', () => {
        expect(initFormGroupWithDetails(666).errors?.['totalMntReglementNotEqualMantantBL']).toBeTrue();
    });
});
