import { DetFacture } from '@/models/det-facture';
import { TypeReglement } from '@/shared/enums/type-reglement';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { truncateMontant } from '@/shared/classes/generic-methods';

export function FactureValidator(conf: { getListDetFacture: () => DetFacture[] }): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const errors: ValidationErrors = {};
        const get = (name: string) => control.get(name);
        const getValue = (name: string) => get(name)?.value;
        const hasValue = (value: any) => value !== null && value !== undefined && value !== '' && value !== 0;
        const addError = (key: string) => {
            errors[key] = true;
        };

        // Call the getter function to get the current list
        const listDetFacture = conf.getListDetFacture();
        let listDetIsExist: boolean = false;
        let sumDetFacture: number = 0;
        if (listDetFacture.length === 0) {
            addError('listDetFactureRequired');
        } else {
            listDetIsExist = true;
            sumDetFacture = listDetFacture.reduce((sum, detFacture) => sum + Number(detFacture.montantProduit), 0);
        }

        // Validate required fields
        /*if (get('personnelId')?.touched) {
            if (!hasValue(getValue('personnelId'))) addError('personnelIdRequired');
        }*/

        if (get('repertoireId')?.touched) {
            if (!hasValue(getValue('repertoireId'))) addError('repertoireIdRequired');
        }

        // Payment validation config
        const reglements = [
            { mnt: 'mntReglement', date: 'dateReglement', numCheque: 'numCheque', typeReglment: 'typeReglment', suffix: '' },
            { mnt: 'mntReglement2', date: 'dateReglement2', numCheque: 'numCheque2', typeReglment: 'typeReglment2', suffix: '2' },
            { mnt: 'mntReglement3', date: 'dateReglement3', numCheque: 'numCheque3', typeReglment: 'typeReglment3', suffix: '3' },
            { mnt: 'mntReglement4', date: 'dateReglement4', numCheque: 'numCheque4', typeReglment: 'typeReglment4', suffix: '4' }
        ];

        const mantantBF: number = getValue('mantantBF');
        const dateBF = getValue('dateBF');
        //const hasMantantBL = mantantBL > 0;
        let totalMntReglement: number = 0;

        // Validate each payment
        reglements.forEach((reg, index) => {
            const dateValue = getValue(reg.date);
            const mntValue = getValue(reg.mnt) || 0;
            const typeReglementValue = getValue(reg.typeReglment) || 0;
            const numChequeValue = getValue(reg.numCheque) || '';
            const prevReg = index > 0 ? reglements[index - 1] : null;
            const nextReg = index < 3 ? reglements[index + 1] : null;

            // Special case for first payment: requires dateBl
            if (index === 0) {
                if (dateValue && dateBF) {
                    totalMntReglement += mntValue;

                    const dateReglement1 = new Date(dateValue);
                    const dateBlFormat = new Date(dateBF);
                    dateReglement1.setHours(0, 0, 0, 0);
                    dateBlFormat.setHours(0, 0, 0, 0);

                    if (dateReglement1 < dateBlFormat) {
                        addError('dateReglementMustEqualOrAfterDateBl');
                    }
                    //validateAmount(reg.suffix, mntValue, hasMantantBL, addError);
                    validateNumCheque(reg.suffix, typeReglementValue, numChequeValue, addError);
                }
                return;
            }

            // For payments 2-4
            if (dateValue) {
                totalMntReglement += mntValue;

                // Check date is after previous payment date
                const prevDateValue = getValue(prevReg!.date);
                const currentDate = new Date(dateValue);
                const previousDate = new Date(prevDateValue);
                previousDate.setHours(0, 0, 0, 0);
                currentDate.setHours(0, 0, 0, 0);

                if (prevDateValue && currentDate <= previousDate) {
                    addError(`dateReglement${reg.suffix}MustBeAfterDateReglement${prevReg!.suffix}`);
                }

                //validateAmount(reg.suffix, mntValue, hasMantantBL, addError);
                validateNumCheque(reg.suffix, typeReglementValue, numChequeValue, addError);
            } else if (nextReg && getValue(nextReg.date)) {
                // Next payment filled without this one
                addError(`dateReglement${reg.suffix}MustBeFilledFirst`);
            }

            if (!dateValue) {
                if (Number(mntValue) !== 0) {
                    addError(`dateReglement${reg.suffix}IsMandatory`);
                }
            }
        });

        const repertoireIdValue = getValue('repertoireId');
        const repertoireIce: string = (getValue('repertoireICE') ?? '').toString().trim();
        const hasEspecePayment: boolean = reglements.some((reg) => {
            const mnt: number = Number(getValue(reg.mnt)) || 0;
            const type = getValue(reg.typeReglment);
            const isEspece: boolean = type === TypeReglement.ESPECE || type === null || type === undefined;
            return mnt > 0 && isEspece;
        });

        if (hasValue(repertoireIdValue) && hasEspecePayment && repertoireIce === '') {
            addError('repertoireIceRequiredForEspece');
        }

        // The BF total is stored truncated, but old rows keep exact decimals; accept either form.
        if (listDetIsExist) {
            const expected = truncateMontant(sumDetFacture);
            if (!approxEquals(totalMntReglement, expected) && !approxEquals(totalMntReglement, sumDetFacture)) {
                addError('totalMntReglementNotEqualMantantBL');
            }
        } else {
            const expected = truncateMontant(mantantBF);
            if (!approxEquals(totalMntReglement, expected) && !approxEquals(totalMntReglement, mantantBF)) {
                addError('totalMntReglementNotEqualMantantBL');
            }
        }

        return Object.keys(errors).length ? errors : null;
    };
}

/** 0.005 float tolerance, tight enough to reject amounts in the same integer bucket. */
function approxEquals(a: number | null | undefined, b: number | null | undefined): boolean {
    return Math.abs(Number(a) - Number(b)) < 0.005;
}

/*function validateAmount(suffix: string, amount: number, hasMantantBL: boolean, addError: (key: string) => void): void {
    const fieldName = suffix ? `mntReglement${suffix}` : 'mntReglement';

    if (hasMantantBL) {
        if (amount <= 0) {
            addError(`${fieldName}MustBeBiggerThanZero`);
        }
    } else if (amount < 0) {
        addError(`${fieldName}MustBeAtLeastEqualZero`);
    }
}*/

function validateNumCheque(suffix: string, typeReglement: number, numCheque: string, addError: (key: string) => void): void {
    const fieldName = suffix ? `numCheque${suffix}` : 'numCheque';

    if (typeReglement === 1 && (!numCheque || numCheque.trim() === '')) {
        addError(`${fieldName}Required`);
    }
}
