import { Component, OnDestroy, OnInit } from '@angular/core';
import { DataService } from '@/shared/services/data-service';
import { Router } from '@angular/router';
import { initObjectLivraison, Livraison } from '@/models/livraison';
import { DetLivraison, initObjectDetLivraison } from '@/models/det-livraison';
import { Subscription } from 'rxjs';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { LivraisonService } from '@/services/livraison/livraison-service';
import { MessageService } from 'primeng/api';
import { LoadingService } from '@/shared/services/loading-service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { initObjectStock, Stock } from '@/models/stock';
import { ajusterMontants, clampRemise, getRemiseMax, hasPermission, mapNumChequeFields, mapToDateTimeBackEnd, truncateMontant } from '@/shared/classes/generic-methods';
import { initObjectPersonnel, Personnel } from '@/models/personnel';
import { LivraisonRequest } from '@/shared/classes/livraison-request';
import { OperationType } from '@/shared/enums/operation-type';
import { ToastModule } from 'primeng/toast';
import { FloatLabelModule } from 'primeng/floatlabel';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { filteredTypeReglement } from '@/shared/enums/type-reglement';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToolbarModule } from 'primeng/toolbar';
import { TableModule } from 'primeng/table';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { MultiSelectModule } from 'primeng/multiselect';
import { DetLivraisonValidator } from '@/validators/det-livraison-validator';
import { LivraisonValidator } from '@/validators/livraison-validator';
import { Etablissement, initObjectEtablissement } from '@/models/etablissement';
import { EtablissementService } from '@/services/etablissement/etablissement-service';
import { initObjectRepertoire, Repertoire } from '@/models/repertoire';
import { StateService } from '@/state/state-service';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { Ville } from '@/models/ville';
import { VilleService } from '@/services/ville/ville-service';
import { RepertoireFormComponent } from '@/components/repertoire-component/repertoire-form-component/repertoire-form-component';
import { StockQuickAddComponent } from '@/components/stock-component/stock-quick-add-component/stock-quick-add-component';
import { Permission } from '@/shared/classes/other/permissions';
import { FactureUpdateComponent } from '@/components/facture-component/facture-update-component/facture-update-component';
import { LivraisonFactureService } from '@/services/livraison/livraison-facture-service';
import { PermissionService } from '@/shared/services/permission-service';
import { areInTheSameDay } from '@/shared/classes/generic-methods';
import { initRole, Role } from '@/shared/classes/role';
import { FactureData } from '@/shared/classes/facture-data';

@Component({
    selector: 'app-livraison-update-component',
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        ToastModule,
        ToolbarModule,
        TableModule,
        IconFieldModule,
        InputIconModule,
        ButtonModule,
        DialogModule,
        FloatLabelModule,
        InputNumberModule,
        InputTextModule,
        DatePickerModule,
        SelectModule,
        IconFieldModule,
        ToggleSwitchModule,
        CheckboxModule,
        MessageModule,
        MultiSelectModule,
        FactureUpdateComponent
    ],
    providers: [DialogService],
    templateUrl: './livraison-update-component.html',
    styleUrl: './livraison-update-component.scss'
})
export class LivraisonUpdateComponent implements OnInit, OnDestroy {
    ref: DynamicDialogRef | null = null;
    permissions: string[] = [];
    hasPermissionAdmin: boolean = false;
    personnelCreationId: number | null = null;
    submitted: boolean = false;
    etablissement: Etablissement = initObjectEtablissement();
    oldLivraison: Livraison | null = null;
    livraison: Livraison = initObjectLivraison();
    listRepertoire: Repertoire[] = [];
    listDetLivraison: DetLivraison[] = [];
    originalListDetLivraison: DetLivraison[] = [];
    listPersonnel: Personnel[] = [];
    listStock: Stock[] = [];
    mapOfPersonnels: Map<number, string> = new Map<number, string>();
    mapOfStocks: Map<number, string> = new Map<number, string>();
    mapOfRepertoire: Map<number, string> = new Map<number, string>();
    subscription!: Subscription;
    dialogStock: boolean = false;
    dialogFacturer: boolean = false;
    factureData: FactureData | null = null;
    role: Role = initRole();
    dialogRegler: boolean = false;
    dialogDeleteStock: boolean = false;
    detLivraisonSelected: DetLivraison = initObjectDetLivraison();
    stockSelected: Stock = initObjectStock();
    repertoireSelected: Repertoire = initObjectRepertoire();
    msg = APP_MESSAGES;
    formGroup!: FormGroup;
    formGroupStock!: FormGroup;
    typeReglements: { label: string; value: number }[] = filteredTypeReglement;
    detailDialogIsNewLine = false;
    private detailExclusionSubscriptions: Subscription[] = [];
    private detailExclusionLock: 'prixVente' | 'remise' | null = null;
    private suspendDetailExclusion = false;

    constructor(
        private livraisonService: LivraisonService,
        private villeService: VilleService,
        private dialogService: DialogService,
        private stateService: StateService,
        private formBuilder: FormBuilder,
        private dataService: DataService,
        private router: Router,
        private messageService: MessageService,
        private etablissementService: EtablissementService,
        private loadingService: LoadingService,
        private livraisonFactureService: LivraisonFactureService,
        private permissionService: PermissionService
    ) { }

    ngOnInit(): void {
        this.permissions = this.stateService.getState().user?.permissions ?? [];
        this.hasPermissionAdmin = hasPermission(this.permissions, [Permission.ALL]);
        this.role = this.permissionService.getCurrentUserRole(Permission.AJOUTER_LIVRAISON, Permission.MODIFIER_LIVRAISON, Permission.SUPPRIMER_LIVRAISON).role;
        this.personnelCreationId = this.stateService.getState().user?.id || null;

        this.submitted = false;
        this.initFormGroupStock();
        this.initFormGroup();

        this.subscription = this.dataService.currentData$.subscribe((data) => {
            if (!data) {
                this.router.navigate(['/livraison']);
                return;
            }
            this.getEtablissement();
            this.livraison = this.adjustLivraison(data.livraison);
            this.oldLivraison = this.livraison.id ? structuredClone(this.livraison) : null;
            this.listDetLivraison = data.detLivraisons;
            this.originalListDetLivraison = structuredClone(data.detLivraisons);
            this.listRepertoire = [initObjectRepertoire(), ...data.listRepertoire];
            this.mapOfRepertoire = this.listRepertoire.reduce((map, repertoire) => map.set(Number(repertoire.id), repertoire.designation), new Map<number, string>());
            this.listPersonnel = [initObjectPersonnel(), ...data.listPersonnel];
            this.mapOfPersonnels = this.listPersonnel.reduce((map, personnel) => map.set(Number(personnel.id), personnel.designation), new Map<number, string>());
            this.listStock = [initObjectStock(), ...data.listStock];
            this.mapOfStocks = this.listStock.reduce((map, stock) => map.set(Number(stock.id), stock.designation), new Map<number, string>());
            this.mapObjectToFormGroup(this.livraison);
            this.repertoireSelected = this.listRepertoire.find((repertoire) => repertoire.id === this.livraison.repertoireId) || initObjectRepertoire();
            this.adjustDetLivraison();
            this.applyNonAdminRestrictions();
        });
    }

    applyNonAdminRestrictions(): void {
        if (!this.role.isAdmin) {
            ['dateBl', 'typeReglment', 'typeReglment2', 'typeReglment3', 'typeReglment4',
             'dateReglement', 'dateReglement2', 'dateReglement3', 'dateReglement4',
             'numCheque', 'numCheque2', 'numCheque3', 'numCheque4',
             'mntReglement', 'mntReglement2', 'mntReglement3', 'mntReglement4'].forEach((name) => this.formGroup.get(name)?.disable());
        }
    }

    getEtablissement() {
        this.etablissementService.getAll().subscribe({
            next: (data: Etablissement[]) => {
                this.etablissement = data[0];
            },
            error: (err) => {
                console.log(err);
            }
        });
    }

    adjustLivraison(livraison: Livraison): Livraison {
        livraison.dateBl = new Date(livraison.dateBl);
        livraison.sysDate = new Date(livraison.sysDate);
        livraison.dateReglement = new Date(livraison.dateReglement);
        livraison.dateReglement2 = livraison.dateReglement2 ? new Date(livraison.dateReglement2) : null;
        livraison.dateReglement3 = livraison.dateReglement3 ? new Date(livraison.dateReglement3) : null;
        livraison.dateReglement4 = livraison.dateReglement4 ? new Date(livraison.dateReglement4) : null;

        return livraison;
    }

    adjustDetLivraison() {
        this.listDetLivraison.forEach((detLivraison: DetLivraison) => {
            detLivraison.stock = this.listStock.find((stock) => stock.id === detLivraison.stockId) || initObjectStock();
        });
        this.formGroup.patchValue({
            detLivraisons: this.listDetLivraison
        });
    }

    mapObjectToFormGroup(livraison: Livraison) {
        this.repertoireSelected = this.listRepertoire.find((repertoire) => repertoire.id === livraison.repertoireId) || initObjectRepertoire();
        this.formGroup.patchValue({
            numLivraison: livraison.numLivraison,
            codeBl: livraison.codeBl,
            dateBl: livraison.dateBl,
            sysDate: livraison.sysDate,
            dateReglement: livraison.dateReglement,
            dateReglement2: livraison.dateReglement2,
            dateReglement3: livraison.dateReglement3,
            dateReglement4: livraison.dateReglement4,
            typeReglment: livraison.typeReglment,
            typeReglment2: livraison.typeReglment2,
            typeReglment3: livraison.typeReglment3,
            typeReglment4: livraison.typeReglment4,
            numCheque: livraison.numCheque,
            numCheque2: livraison.numCheque2,
            numCheque3: livraison.numCheque3,
            numCheque4: livraison.numCheque4,
            mntReglement: livraison.mntReglement === 0 ? null : livraison.mntReglement,
            mntReglement2: livraison.mntReglement2 === 0 ? null : livraison.mntReglement2,
            mntReglement3: livraison.mntReglement3 === 0 ? null : livraison.mntReglement3,
            mntReglement4: livraison.mntReglement4 === 0 ? null : livraison.mntReglement4,
            codeTransport: livraison.codeTransport,
            mantantBL: livraison.mantantBL,
            personnelId: livraison.personnelId,
            repertoireId: this.repertoireSelected?.id,
            repertoireDesignation: this.repertoireSelected?.designation || '',
            repertoireTel1: this.repertoireSelected?.tel1 || '',
            repertoireTel2: this.repertoireSelected?.tel2 || '',
            repertoireAdresse: this.repertoireSelected?.adresse || '',
            remarqueClient: this.repertoireSelected?.observation || ''
        });
        this.formGroup.get('sysDate')?.disable();
        this.formGroup.updateValueAndValidity(); // Trigger re-validation after listDetLivraison is set
    }

    initFormGroupStock() {
        this.detailExclusionSubscriptions.forEach((subscription) => subscription.unsubscribe());
        this.detailExclusionSubscriptions = [];
        this.detailExclusionLock = null;

        this.formGroupStock = this.formBuilder.group(
            {
                designation: [{ value: this.stockSelected.designation, disabled: true }],
                qteStock: [{ value: this.stockSelected.qteStockImport, disabled: true }],
                //prixVenteMin: [{ value: this.stockSelected.prixVentMin2 || 0, disabled: true }],
                qteLivrer: [null, [Validators.required]],
                prixVente: [this.stockSelected.pvttc, [Validators.min(0)]],
                remiseLivraison: [null, [Validators.min(0), Validators.max(100)]],
                montantProduit: [{ value: 0, disabled: true }]
            },
            { validators: DetLivraisonValidator({ getStock: () => this.stockSelected, getIsAdmin: () => this.role.isAdmin }) }
        );

        // New detail lines: for non-admins, prixVente and remise are mutually exclusive and reversible.
        if (!this.role.isAdmin && this.detailDialogIsNewLine) {
            const prixVente = this.formGroupStock.get('prixVente')!;
            const remiseLivraison = this.formGroupStock.get('remiseLivraison')!;

            this.detailExclusionSubscriptions.push(
                prixVente.valueChanges.subscribe((value) => {
                    if (this.suspendDetailExclusion) return;
                    if (value !== this.stockSelected.pvttc) {
                        this.detailExclusionLock = 'prixVente';
                        remiseLivraison.disable({ emitEvent: false });
                    } else if (this.detailExclusionLock === 'prixVente') {
                        this.detailExclusionLock = null;
                        remiseLivraison.enable({ emitEvent: false });
                    }
                }),
                remiseLivraison.valueChanges.subscribe((value) => {
                    if (this.suspendDetailExclusion) return;
                    if (Number(value ?? 0) > 0) {
                        this.detailExclusionLock = 'remise';
                        prixVente.disable({ emitEvent: false });
                    } else if (this.detailExclusionLock === 'remise') {
                        this.detailExclusionLock = null;
                        prixVente.enable({ emitEvent: false });
                    }
                })
            );
        }
    }

    getRemiseMaxDisplay(): number {
        return Math.floor(getRemiseMax(this.stockSelected) * 100) / 100;
    }

    initFormGroup() {
        this.formGroup = this.formBuilder.group(
            {
                numLivraison: [0],
                codeBl: [{ value: '', disabled: true }, [Validators.required]],
                dateBl: [new Date(), [Validators.required]],
                sysDate: [{ value: new Date(), disabled: true }, [Validators.required]],
                dateReglement: [new Date(), [Validators.required]],
                dateReglement2: [null],
                dateReglement3: [null],
                dateReglement4: [null],
                typeReglment: [0],
                typeReglment2: [0],
                typeReglment3: [0],
                typeReglment4: [0],
                numCheque: [''],
                numCheque2: [''],
                numCheque3: [''],
                numCheque4: [''],
                mantantBL: [0],
                mntReglement: [null],
                mntReglement2: [null],
                mntReglement3: [null],
                mntReglement4: [null],
                personnelId: [null, [Validators.required, Validators.min(1)]],
                repertoireId: [null, [Validators.required, Validators.min(1)]],
                stockId: [0],
                codeTransport: [''],
                remarqueClient: [''],
                repertoireDesignation: [''],
                repertoireTel1: ['', [Validators.maxLength(10)]],
                repertoireTel2: ['', [Validators.maxLength(10)]],
                repertoireAdresse: ['']
            },
            { validators: LivraisonValidator({ getListDetLivraison: () => this.listDetLivraison }) }
        );
        this.enableDisableInfoRepertoire();
    }

    enableDisableInfoRepertoire() {
        if (this.hasPermissionAdmin) {
            this.formGroup.get('repertoireDesignation')?.enable();
            this.formGroup.get('repertoireTel1')?.enable();
            this.formGroup.get('repertoireTel2')?.enable();
            this.formGroup.get('repertoireAdresse')?.enable();
        } else {
            this.formGroup.get('repertoireDesignation')?.disable();
            this.formGroup.get('repertoireTel1')?.disable();
            this.formGroup.get('repertoireTel2')?.disable();
            this.formGroup.get('repertoireAdresse')?.disable();
        }

        this.formGroup.updateValueAndValidity();
    }

    mapFormToLivraison() {
        this.livraison.numLivraison = this.formGroup.get('numLivraison')?.value;
        this.livraison.codeBl = this.formGroup.get('codeBl')?.value;
        this.livraison.dateBl = this.formGroup.get('dateBl')?.value;
        this.livraison.sysDate = this.formGroup.get('sysDate')?.value;
        this.livraison.dateReglement = this.formGroup.get('dateReglement')?.value;
        this.livraison.dateReglement2 = this.formGroup.get('dateReglement2')?.value;
        this.livraison.dateReglement3 = this.formGroup.get('dateReglement3')?.value;
        this.livraison.dateReglement4 = this.formGroup.get('dateReglement4')?.value;
        this.livraison.typeReglment = this.formGroup.get('typeReglment')?.value;
        this.livraison.typeReglment2 = this.formGroup.get('typeReglment2')?.value;
        this.livraison.typeReglment3 = this.formGroup.get('typeReglment3')?.value;
        this.livraison.typeReglment4 = this.formGroup.get('typeReglment4')?.value;
        this.livraison.numCheque = this.formGroup.get('numCheque')?.value;
        this.livraison.numCheque2 = this.formGroup.get('numCheque2')?.value;
        this.livraison.numCheque3 = this.formGroup.get('numCheque3')?.value;
        this.livraison.numCheque4 = this.formGroup.get('numCheque4')?.value;
        this.livraison.mantantBL = this.formGroup.get('mantantBL')?.value;
        this.livraison.mntReglement = this.formGroup.get('mntReglement')?.value || 0;
        this.livraison.mntReglement2 = this.formGroup.get('mntReglement2')?.value || 0;
        this.livraison.mntReglement3 = this.formGroup.get('mntReglement3')?.value || 0;
        this.livraison.mntReglement4 = this.formGroup.get('mntReglement4')?.value || 0;
        this.livraison.personnelId = this.formGroup.get('personnelId')?.value;
        this.livraison.repertoireId = this.formGroup.get('repertoireId')?.value;
        this.livraison.codeTransport = this.formGroup.get('codeTransport')?.value;
        this.livraison.repertoireObservation = this.formGroup.get('remarqueClient')?.value;
    }

    openCloseDialogStock(openClose: boolean): void {
        this.dialogStock = openClose;
    }

    openCloseDialogDeleteStock(openClose: boolean): void {
        this.dialogDeleteStock = openClose;
    }

    onChangeIdRepertoire() {
        this.repertoireSelected = this.listRepertoire.find((repertoire) => repertoire.id === this.formGroup.get('repertoireId')?.value) || initObjectRepertoire();

        if (this.repertoireSelected && this.repertoireSelected.id !== null && this.repertoireSelected.id !== undefined) {
            this.formGroup.patchValue({
                repertoireDesignation: this.repertoireSelected.designation,
                repertoireTel1: this.repertoireSelected.tel1,
                repertoireTel2: this.repertoireSelected.tel2,
                repertoireAdresse: this.repertoireSelected.adresse,
                remarqueClient: this.repertoireSelected.observation
            });

            this.enableDisableInfoRepertoire();
        } else {
            this.formGroup.patchValue({
                repertoireDesignation: '',
                repertoireTel1: '',
                repertoireTel2: '',
                repertoireAdresse: '',
                remarqueClient: ''
            });

            this.enableDisableInfoRepertoire();
        }
    }

    onChangeIdStock() {
        this.detLivraisonSelected = this.listDetLivraison.find((detLivraison) => detLivraison.stockId === this.formGroup.get('stockId')?.value) || initObjectDetLivraison();
        this.stockSelected = this.listStock.find((stock) => stock.id === this.formGroup.get('stockId')?.value) || initObjectStock();

        if (this.stockSelected.id !== null && this.stockSelected.id !== undefined) {
            if (this.detLivraisonSelected.stockId === null) {
                this.detLivraisonSelected.stockId = this.stockSelected.id;
                this.detLivraisonSelected.stockDesignation = this.stockSelected.designation;
                this.detLivraisonSelected.stockQteStock = this.stockSelected.qteStock;
                this.detLivraisonSelected.stockPvttc = this.stockSelected.pvttc;
                this.detLivraisonSelected.stockPattc = this.stockSelected.pattc;
            }

            this.detailDialogIsNewLine = true;
            this.initFormGroupStock();
            this.onChangeMontantProduit();
            this.openCloseDialogStock(true);
        }

        this.formGroup.patchValue({
            stockId: 0
        });
    }

    mapFormGroupStockToObject(formGroup: FormGroup, detailLivraison: DetLivraison): DetLivraison {
        detailLivraison.stock = structuredClone(this.stockSelected);
        detailLivraison.prixVente = formGroup.get('prixVente')?.value;
        detailLivraison.qteLivrer = formGroup.get('qteLivrer')?.value || 0;
        detailLivraison.remiseLivraison = formGroup.get('remiseLivraison')?.value || 0;
        detailLivraison.avecRemise = detailLivraison.remiseLivraison > 0;
        detailLivraison.montantProduit = formGroup.get('montantProduit')?.value;

        return detailLivraison;
    }

    updateList(detailLivraison: DetLivraison, list: DetLivraison[], operationType: OperationType, stockId?: bigint): DetLivraison[] {
        if (operationType === OperationType.ADD) {
            list = [...list, detailLivraison];
        } else if (operationType === OperationType.MODIFY) {
            let index = list.findIndex((x) => x.stockId === detailLivraison.stockId);
            if (index > -1) {
                list[index] = structuredClone(detailLivraison);
            }
        } else if (operationType === OperationType.DELETE) {
            list = list.filter((x) => x.stockId !== stockId);
        }
        return list;
    }

    updateListRepertoire(repertoire: Repertoire, list: Repertoire[], operationType: OperationType, id?: bigint): Repertoire[] {
        if (operationType === OperationType.ADD) {
            list = [...list, repertoire];
        } else if (operationType === OperationType.MODIFY) {
            let index = list.findIndex((x) => x.id === repertoire.id);
            if (index > -1) {
                list[index] = repertoire;
            }
        } else if (operationType === OperationType.DELETE) {
            list = list.filter((x) => x.id !== id);
        }
        return list;
    }

    recuppererDetLivraison(operation: number, detLivraisonEdit: DetLivraison) {
        if (detLivraisonEdit && detLivraisonEdit.stockId) {
            this.detLivraisonSelected = structuredClone(detLivraisonEdit);
            if (operation === 1) {
                this.stockSelected = this.listStock.find((x) => x.id === this.detLivraisonSelected.stockId) || initObjectStock();
                this.detLivraisonSelected.stock = structuredClone(this.stockSelected);

                this.detailDialogIsNewLine = false;
                this.initFormGroupStock();

                this.suspendDetailExclusion = true;
                try {
                    this.formGroupStock.patchValue({
                        designation: this.stockSelected.designation,
                        qteStock: this.stockSelected.qteStockImport,
                        //prixVenteMin: this.stockSelected.prixVentMin2 || 0,
                        prixVente: this.detLivraisonSelected.prixVente,
                        qteLivrer: this.detLivraisonSelected.qteLivrer,
                        remiseLivraison: this.detLivraisonSelected.remiseLivraison,
                        montantProduit: this.detLivraisonSelected.montantProduit
                    });
                } finally {
                    this.suspendDetailExclusion = false;
                }

                this.formGroupStock.get('designation')?.disable();
                this.formGroupStock.get('qteStock')?.disable();
                //this.formGroupStock.get('prixVenteMin')?.disable();
                this.formGroupStock.get('montantProduit')?.disable();
                if (!this.role.isAdmin && this.livraison.id) {
                    this.formGroupStock.get('qteLivrer')?.disable();
                    this.formGroupStock.get('prixVente')?.disable();
                }

                this.openCloseDialogStock(true);
            } else {
                this.openCloseDialogDeleteStock(true);
            }
        } else {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
        }
    }

    limiterRemiseLivraison(event: { value: number | null }): void {
        const remise = clampRemise(event.value);
        if (remise !== null && remise !== event.value) {
            this.formGroupStock.patchValue({ remiseLivraison: remise });
        }
    }

    onChangeMontantProduit() {
        let montant: number = this.formGroupStock.get('prixVente')?.value * (this.formGroupStock.get('qteLivrer')?.value || 0);
        let remise: number = montant * (this.formGroupStock.get('remiseLivraison')?.value || 0) * 0.01;
        this.suspendDetailExclusion = true;
        try {
            this.formGroupStock.patchValue({ montantProduit: montant - remise });
        } finally {
            this.suspendDetailExclusion = false;
        }
    }

    validerStock() {
        let updatedDetLivraison = structuredClone(this.detLivraisonSelected);

        updatedDetLivraison = this.mapFormGroupStockToObject(this.formGroupStock, updatedDetLivraison);

        if (updatedDetLivraison.stockId) {
            let exist: boolean = this.listDetLivraison.some((detLivraison: DetLivraison) => detLivraison.stockId === updatedDetLivraison.stockId);

            if (exist) {
                this.listDetLivraison = this.updateList(updatedDetLivraison, this.listDetLivraison, OperationType.MODIFY, updatedDetLivraison.stockId);
            } else {
                this.listDetLivraison = this.updateList(updatedDetLivraison, this.listDetLivraison, OperationType.ADD);
            }
        }

        this.calculerMontantTotal();
        this.stockSelected = initObjectStock();
        this.formGroup.patchValue({ stockId: null });
        this.formGroup.updateValueAndValidity(); // Trigger re-validation after listDetLivraison changes
        this.openCloseDialogStock(false);
    }

    recupperer(operation: number, detLivraisonEdit: DetLivraison) {
        if (detLivraisonEdit && detLivraisonEdit.stockId) {
            this.detLivraisonSelected = structuredClone(detLivraisonEdit);
            if (operation === 1) {
                this.detailDialogIsNewLine = false;
                this.initFormGroupStock();
                this.suspendDetailExclusion = true;
                try {
                    this.formGroupStock.patchValue({
                        designation: this.detLivraisonSelected.stock?.designation,
                        //prixVenteMin: this.detLivraisonSelected.stock?.prixVentMin2 || 0,
                        qteStock: this.detLivraisonSelected.stock?.qteStockImport,
                        qteLivrer: this.detLivraisonSelected.qteLivrer,
                        prixVente: this.detLivraisonSelected.prixVente,
                        remiseLivraison: this.detLivraisonSelected.remiseLivraison
                    });
                } finally {
                    this.suspendDetailExclusion = false;
                }
                this.openCloseDialogStock(true);
            } else if (operation === 2) {
                this.openCloseDialogDeleteStock(true);
            }
        } else {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
        }
    }

    getReglementDataFromFormGroup(livraison: Livraison, formGroup: FormGroup) {
        livraison.dateReglement = formGroup.get('dateReglement')?.value;
        livraison.dateReglement2 = formGroup.get('dateReglement2')?.value;
        livraison.dateReglement3 = formGroup.get('dateReglement3')?.value;
        livraison.dateReglement4 = formGroup.get('dateReglement4')?.value;
        livraison.mntReglement = formGroup.get('mntReglement')?.value || 0;
        livraison.mntReglement2 = formGroup.get('mntReglement2')?.value || 0;
        livraison.mntReglement3 = formGroup.get('mntReglement3')?.value || 0;
        livraison.mntReglement4 = formGroup.get('mntReglement4')?.value || 0;
    }

    patchMontantReglement(livraison: Livraison, formGroup: FormGroup) {
        formGroup.patchValue({
            mntReglement: livraison.mntReglement === 0 ? null : livraison.mntReglement,
            mntReglement2: livraison.mntReglement2 === 0 ? null : livraison.mntReglement2,
            mntReglement3: livraison.mntReglement3 === 0 ? null : livraison.mntReglement3,
            mntReglement4: livraison.mntReglement4 === 0 ? null : livraison.mntReglement4
        });
    }

    calculerMontantTotal() {
        this.livraison.mantantBL = truncateMontant(this.listDetLivraison.reduce((total: number, detLivraison: DetLivraison) => total + Number(detLivraison.montantProduit), 0));
        this.formGroup.get('mantantBL')?.setValue(this.livraison.mantantBL);
        this.getReglementDataFromFormGroup(this.livraison, this.formGroup);
        this.livraison = ajusterMontants(this.livraison, this.livraison.mantantBL);
        this.patchMontantReglement(this.livraison, this.formGroup);
    }

    deleteDetLivraison() {
        let stockId: bigint = this.detLivraisonSelected?.stockId || 0n;
        this.listDetLivraison = this.updateList(this.detLivraisonSelected, this.listDetLivraison, OperationType.DELETE, stockId);
        this.calculerMontantTotal();
        this.formGroup.updateValueAndValidity(); // Trigger re-validation after listDetLivraison changes
        this.openCloseDialogDeleteStock(false);
    }

    mapFormGroupToObject(formGroup: FormGroup, livraison: Livraison): Livraison {
        livraison.dateBl = mapToDateTimeBackEnd(formGroup.get('dateBl')?.value);
        livraison.sysDate = mapToDateTimeBackEnd(formGroup.get('sysDate')?.value);
        livraison.dateReglement = mapToDateTimeBackEnd(formGroup.get('dateReglement')?.value);
        livraison.dateReglement2 = formGroup.get('dateReglement2')?.value ? mapToDateTimeBackEnd(formGroup.get('dateReglement2')?.value) : null;
        livraison.dateReglement3 = formGroup.get('dateReglement3')?.value ? mapToDateTimeBackEnd(formGroup.get('dateReglement3')?.value) : null;
        livraison.dateReglement4 = formGroup.get('dateReglement4')?.value ? mapToDateTimeBackEnd(formGroup.get('dateReglement4')?.value) : null;
        livraison.personnelId = formGroup.get('personnelId')?.value;
        livraison.repertoireId = formGroup.get('repertoireId')?.value;
        livraison.typeReglment = formGroup.get('typeReglment')?.value;
        livraison.typeReglment2 = formGroup.get('typeReglment2')?.value;
        livraison.typeReglment3 = formGroup.get('typeReglment3')?.value;
        livraison.typeReglment4 = formGroup.get('typeReglment4')?.value;
        mapNumChequeFields(formGroup, livraison);
        livraison.mantantBL = formGroup.get('mantantBL')?.value;
        livraison.mntReglement = formGroup.get('mntReglement')?.value || 0;
        livraison.mntReglement2 = formGroup.get('mntReglement2')?.value || 0;
        livraison.mntReglement3 = formGroup.get('mntReglement3')?.value || 0;
        livraison.mntReglement4 = formGroup.get('mntReglement4')?.value || 0;
        livraison.codeTransport = formGroup.get('codeTransport')?.value;
        livraison.repertoireObservation = formGroup.get('remarqueClient')?.value;

        livraison.repertoireDesignation = formGroup.get('repertoireDesignation')?.value;
        livraison.repertoireTel1 = formGroup.get('repertoireTel1')?.value;
        livraison.repertoireTel2 = formGroup.get('repertoireTel2')?.value;
        livraison.repertoireAdresse = formGroup.get('repertoireAdresse')?.value;

        return livraison;
    }

    giveMeMntBlBenefice(livraison: Livraison, detLivraisons: DetLivraison[], etablissement: Etablissement) {
        let mntp: number = 0;
        for (let detlivraison of detLivraisons) {
            let charge = (detlivraison.stockPattc || 0 * 0) /*(etablissement && etablissement.pourcentageLiv ? etablissement.pourcentageLiv : 0)*/ / 100;
            mntp += detlivraison.montantProduit - (detlivraison.qteLivrer || 0) * (detlivraison.stockPattc || 0 + charge);
        }
        livraison.mantantBLBenefice = mntp;
    }

    giveMeMntReel(livraison: Livraison, detLivraisons: DetLivraison[]) {
        let mntReel: number = detLivraisons.reduce((total: number, detLivraison: DetLivraison) => Number(total) + Number(detLivraison.montantProduit), 0);
        livraison.mantantBLReel = mntReel;
    }

    giveMeMntBLPourcent(livraison: Livraison) {
        let infinity: number = 1;
        if (livraison.mantantBLBenefice == 0 && livraison.mantantBL == 0) infinity = 0;
        if (livraison.mantantBL == 0) infinity = 0;
        let mntBenPourcent: number = livraison.mantantBL > 0 ? (livraison.mantantBLBenefice * 100) / livraison.mantantBL : 5555.0;

        livraison.mantantBLPourcent = mntBenPourcent;

        livraison.infinity = infinity;
    }

    reglerNonRegler() {
        this.livraison.reglerNonRegler = this.livraison.reglerNonRegler === 0 ? 1 : 0;
    }

    /***************************************** Facturer ********************************************/
    canFacturer(): boolean {
        return !!this.livraison.id && !this.livraison.facturer && areInTheSameDay(this.role, this.livraison.sysDate, new Date(), false);
    }

    async viderAjouterFacture() {
        this.loadingService.show();

        try {
            // Work on a copy: mapFormGroupToObject shifts the date fields (mapToDateTimeBackEnd),
            // and the livraison being edited must stay untouched until it is saved.
            const livraisonForFacture: Livraison = this.mapFormGroupToObject(this.formGroup, structuredClone(this.livraison));
            this.factureData = await this.livraisonFactureService.buildFactureData(livraisonForFacture, this.listDetLivraison, {
                listPersonnel: this.listPersonnel,
                listRepertoire: this.listRepertoire,
                listStock: this.listStock
            });

            if (this.factureData) {
                this.dialogFacturer = true;
            }
        } finally {
            this.loadingService.hide();
        }
    }

    onFactureSaved() {
        this.dialogFacturer = false;
        this.factureData = null;
        this.livraison.facturer = true;
    }

    prepareLivraison() {
        this.giveMeMntBlBenefice(this.livraison, this.listDetLivraison, this.etablissement);
        this.giveMeMntReel(this.livraison, this.listDetLivraison);
        this.giveMeMntBLPourcent(this.livraison);

        if (this.livraison.mantantBL == 0) {
            this.livraison.reglerNonRegler = 1;
        }
    }

    miseAjour() {
        this.submitted = true;
        let trvErreur: boolean = false;
        if (!trvErreur) {
            if (!this.formGroup.get('repertoireId')?.value || !this.formGroup.get('personnelId')?.value || this.listDetLivraison.length === 0) {
                this.submitted = true;
                this.formGroup.markAllAsTouched();
                this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageFormInvalid });
                return;
            }

            // Normalize old rows on save: truncate the total and re-split the payments even if no line was edited.
            this.calculerMontantTotal();
            this.livraison = this.mapFormGroupToObject(this.formGroup, this.livraison);
            this.prepareLivraison();

            let livraisonRequest: LivraisonRequest = {
                livraison: this.livraison,
                detLivraisons: this.listDetLivraison
            };

            if (this.livraison.id) {
                this.livraisonService.update(this.livraison.id, livraisonRequest).subscribe({
                    next: (data: Livraison) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: this.msg.summary.labelSuccess,
                            detail: this.msg.messages.messageUpdateSuccess
                        });

                        this.router.navigate(['/livraison']);
                    },
                    error: (err) => {
                        console.log(err);
                        this.loadingService.hide();
                        this.messageService.add({
                            severity: 'error',
                            summary: this.msg.summary.labelError,
                            detail: this.msg.messages.messageErrorProduite
                        });
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            } else {
                livraisonRequest.livraison.employeOperateurId = BigInt(this.personnelCreationId || 0);
                this.livraisonService.create(livraisonRequest).subscribe({
                    next: (data: Livraison) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: this.msg.summary.labelSuccess,
                            detail: this.msg.messages.messageAddSuccess
                        });

                        this.router.navigate(['/livraison']);
                    },
                    error: (err) => {
                        console.log(err);
                        this.loadingService.hide();
                        this.messageService.add({
                            severity: 'error',
                            summary: this.msg.summary.labelError,
                            detail: this.msg.messages.messageErrorProduite
                        });
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            }
        }
    }

    fermer() {
        this.router.navigate(['/livraison']);
    }

    ngOnDestroy(): void {
        this.subscription.unsubscribe();
        this.detailExclusionSubscriptions.forEach((subscription) => subscription.unsubscribe());
        this.detailExclusionSubscriptions = [];
    }

    showAddStock() {
        this.ref = this.dialogService.open(StockQuickAddComponent, {
            header: `${this.msg.buttons.ajouter} ${this.msg.components.stock.stock}`,
            modal: true,
            closable: false,
            breakpoints: { '960px': '90vw' },
            style: { width: '500px', maxWidth: '100%' }
        });

        this.ref?.onClose.subscribe((result) => {
            if (result?.data) {
                const stock = result.data as Stock;
                const list = this.listStock.filter((item) => item.id !== null && Number(item.id) > 0);
                this.listStock = [initObjectStock(), ...list, stock];
                this.mapOfStocks = this.listStock.reduce((map, item) => map.set(Number(item.id), item.designation), new Map<number, string>());
                this.formGroup.patchValue({ stockId: stock.id });
                this.onChangeIdStock();
            }
        });
    }

    viderAjouterRepertoire() {
        this.showAddRepertoire(initObjectRepertoire());
    }

    showAddRepertoire(repertoire: Repertoire) {
        let listVille: Ville[] = [];
        this.villeService.getVilles().subscribe({
            next: (data) => {
                listVille = data;

                this.ref = this.dialogService.open(RepertoireFormComponent, {
                    header: `${this.msg.messages.miseAJour} ${this.msg.components.repertoire.label}`,
                    breakpoints: { '960px': '90vw' },
                    modal: true,
                    closable: false,
                    style: { width: '500px', maxWidth: '100%' },
                    data: {
                        villes: listVille,
                        personnel: this.listPersonnel,
                        repertoire
                    }
                });

                this.ref?.onClose.subscribe((result) => {
                    console.log('result', result);
                    if (result) {
                        let list: Repertoire[] = this.sortListRepertoire(this.updateListRepertoire(result.data, this.listRepertoire, result.operationType));
                        this.listRepertoire = [initObjectRepertoire(), ...list];
                    }
                });
            },
            error: (err) => {
                console.log(err);
                this.loadingService.hide();
                this.messageService.add({
                    severity: 'error',
                    summary: this.msg.summary.labelError,
                    detail: this.msg.messages.messageErrorProduite
                });
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    sortListRepertoire(listRepertoire: Repertoire[]): Repertoire[] {
        return listRepertoire.sort((a, b) => a.designation.localeCompare(b.designation));
    }
}
