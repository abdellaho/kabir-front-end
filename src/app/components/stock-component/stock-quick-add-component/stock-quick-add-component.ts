import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DynamicDialogRef } from 'primeng/dynamicdialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { catchError, firstValueFrom, of } from 'rxjs';

import { Fournisseur } from '@/models/fournisseur';
import { initObjectStock, Stock } from '@/models/stock';
import { FournisseurService } from '@/services/fournisseur/fournisseur-service';
import { StockService } from '@/services/stock/stock-service';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { calculerRemiseMax1, initObjectSearch } from '@/shared/classes/generic-methods';
import { OperationType } from '@/shared/enums/operation-type';
import { TypeSearch } from '@/shared/enums/type-search';
import { filteredTypeProduit } from '@/shared/enums/type-produit';
import { LoadingService } from '@/shared/services/loading-service';
import { NegativeValidator } from '@/validators/negative-validator';
import { StockQuickValidator } from '@/validators/stock-quick-validator';

@Component({
    selector: 'app-stock-quick-add-component',
    imports: [CommonModule, ReactiveFormsModule, ButtonModule, FloatLabelModule, InputNumberModule, InputTextModule, MessageModule, SelectModule],
    templateUrl: './stock-quick-add-component.html'
})
export class StockQuickAddComponent implements OnInit {
    formGroup!: FormGroup;
    submitted = false;
    listFournisseur: Fournisseur[] = [];
    typeProduits = filteredTypeProduit;
    msg = APP_MESSAGES;

    private readonly DEFAULT_TVA = 20;

    constructor(
        private formBuilder: FormBuilder,
        private fournisseurService: FournisseurService,
        private stockService: StockService,
        private messageService: MessageService,
        private loadingService: LoadingService,
        public ref: DynamicDialogRef
    ) {
        this.initFormGroup();
    }

    ngOnInit(): void {
        const objectSearch: Fournisseur = initObjectSearch(false, false, TypeSearch.Fournisseur);
        this.fournisseurService.search(objectSearch).subscribe({
            next: (data: Fournisseur[]) => {
                this.listFournisseur = data;
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    initFormGroup(): void {
        this.formGroup = this.formBuilder.group(
            {
                fournisseurId: [0, [Validators.required, Validators.min(1)]],
                designation: ['', [Validators.required, Validators.maxLength(50)]],
                typeProduit: [0, [Validators.required, Validators.min(1)]],
                pattc: [null, [Validators.required, NegativeValidator]],
                pvttc: [null, [Validators.required, NegativeValidator]],
                prixVentMin1: [null, [NegativeValidator]],
                remiseMax1: [{ value: null, disabled: true }]
            },
            { validators: [StockQuickValidator] }
        );
    }

    calculerRemiseMax1(): void {
        this.formGroup.patchValue({
            remiseMax1: calculerRemiseMax1(this.formGroup.get('pvttc')?.value, this.formGroup.get('prixVentMin1')?.value)
        });
    }

    async save(): Promise<void> {
        this.submitted = true;

        if (this.formGroup.invalid) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageFormInvalid });
            return;
        }

        this.loadingService.show();
        const stock = this.mapFormGroupToObject(this.formGroup, initObjectStock());

        if (await this.checkIfExists(stock)) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.components.stock.messageDesignationExistDeja });
            this.loadingService.hide();
            return;
        }

        this.stockService.create(stock).subscribe({
            next: (created: Stock) => {
                this.ref.close({ data: created, operationType: OperationType.ADD });
            },
            error: (error: any) => {
                console.error(error);
                this.loadingService.hide();
                this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    private async checkIfExists(stock: Stock): Promise<boolean> {
        try {
            return await firstValueFrom(this.stockService.exist(stock).pipe(catchError(() => of(false))));
        } catch {
            return false;
        }
    }

    private mapFormGroupToObject(formGroup: FormGroup, stock: Stock): Stock {
        stock.fournisseurId = formGroup.get('fournisseurId')?.value;
        stock.designation = formGroup.get('designation')?.value;
        stock.typeProduit = formGroup.get('typeProduit')?.value ?? 0;
        stock.pattc = formGroup.get('pattc')?.value ?? 0;
        stock.pvttc = formGroup.get('pvttc')?.value ?? 0;
        // Fixed 20% TVA for quick-created stocks (field removed from this dialog).
        stock.tva = this.DEFAULT_TVA;
        stock.prixVentMin1 = formGroup.get('prixVentMin1')?.value ?? 0;
        stock.remiseMax1 = calculerRemiseMax1(stock.pvttc, stock.prixVentMin1);
        this.formGroup.patchValue({ remiseMax1: stock.remiseMax1 }, { emitEvent: false });
        // benifice deliberately stays pvttc-based (the main stock screen uses the lowest positive
        // minimum price); this dialog only adds prixVentMin1/remiseMax1, so the margin is unchanged.
        const pvMin = stock.pvttc;
        stock.benifice = pvMin == 0 ? 100 : ((pvMin - stock.pattc) / pvMin) * 100;

        return stock;
    }

    close(): void {
        this.ref.close(null);
    }
}
