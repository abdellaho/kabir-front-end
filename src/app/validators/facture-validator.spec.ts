import { FormControl, FormGroup } from '@angular/forms';

import { TypeReglement } from '@/shared/enums/type-reglement';
import { FactureValidator } from '@/validators/facture-validator';

function initFormGroup(overrides: Record<string, unknown> = {}, detFactures: any[] = []): FormGroup {
    const formGroup = new FormGroup(
        {
            repertoireId: new FormControl(1),
            repertoireICE: new FormControl(''),
            dateBF: new FormControl(new Date(2026, 0, 1)),
            mantantBF: new FormControl(100),
            typeReglment: new FormControl(TypeReglement.ESPECE),
            mntReglement: new FormControl(100),
            dateReglement: new FormControl(new Date(2026, 0, 2)),
            numCheque: new FormControl(''),
            typeReglment2: new FormControl(TypeReglement.ESPECE),
            mntReglement2: new FormControl(0),
            dateReglement2: new FormControl(null),
            numCheque2: new FormControl(''),
            typeReglment3: new FormControl(TypeReglement.ESPECE),
            mntReglement3: new FormControl(0),
            dateReglement3: new FormControl(null),
            numCheque3: new FormControl(''),
            typeReglment4: new FormControl(TypeReglement.ESPECE),
            mntReglement4: new FormControl(0),
            dateReglement4: new FormControl(null),
            numCheque4: new FormControl('')
        },
        { validators: FactureValidator({ getListDetFacture: () => detFactures }) }
    );

    formGroup.patchValue(overrides);

    return formGroup;
}

describe('FactureValidator', () => {
    it('requires the client ICE when a cash payment has a positive amount', () => {
        const formGroup = initFormGroup();

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeTrue();
    });

    it('does not require the client ICE when the client has one', () => {
        const formGroup = initFormGroup({ repertoireICE: '123456789012345' });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeUndefined();
    });

    it('checks every payment slot, including the second one', () => {
        const formGroup = initFormGroup({
            typeReglment: TypeReglement.VIREMENT,
            mntReglement: 0,
            mntReglement2: 50,
            dateReglement2: new Date(2026, 0, 3)
        });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeTrue();
    });

    it('does not require the client ICE for non-cash payments', () => {
        const formGroup = initFormGroup({
            typeReglment: TypeReglement.CHEQUE,
            numCheque: '123',
            typeReglment2: TypeReglement.VIREMENT,
            mntReglement2: 50,
            dateReglement2: new Date(2026, 0, 3)
        });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeUndefined();
    });

    it('does not require the client ICE when the cash amount is zero', () => {
        const formGroup = initFormGroup({ mntReglement: 0 });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeUndefined();
    });

    it('does not require the client ICE when no client is selected with null', () => {
        const formGroup = initFormGroup({ repertoireId: null });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeUndefined();
    });

    it('does not require the client ICE when no client is selected with zero', () => {
        const formGroup = initFormGroup({ repertoireId: 0 });

        expect(formGroup.errors?.['repertoireIceRequiredForEspece']).toBeUndefined();
    });

    it('accepts a negative total balanced by a negative payment', () => {
        const formGroup = initFormGroup(
            {
                mantantBF: -120,
                mntReglement: -120,
                dateReglement: new Date(2026, 0, 2)
            },
            [{ montantProduit: -120 }]
        );

        expect(formGroup.errors?.['totalMntReglementNotEqualMantantBL']).toBeUndefined();
    });

    function initFormGroupWithDetails(payment: number): FormGroup {
        return initFormGroup(
            { mantantBF: 665.56, mntReglement: payment },
            [{ montantProduit: 665.56 }]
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
