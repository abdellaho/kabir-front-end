import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { Table, TableModule } from 'primeng/table';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageModule } from 'primeng/message';
import { InputTextModule } from 'primeng/inputtext';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { initObjectStock, Stock } from '@/models/stock';
import { DetailBonSortie, initObjectDetailBonSortie } from '@/models/detail-bon-sortie';
import { calculerTotalBonSortie } from '@/shared/classes/bon-sortie-total';
import { BonSortie, initObjectBonSortie } from '@/models/bon-sortie';
import { BonSortieService } from '@/services/bon-sortie/bon-sortie-service';
import { StockService } from '@/services/stock/stock-service';
import { MessageService } from 'primeng/api';
import { LoadingService } from '@/shared/services/loading-service';
import { areInTheSameDay, arrayToMap, getElementFromMap, initObjectSearch, mapToDateTimeBackEnd, toLocalDate } from '@/shared/classes/generic-methods';
import { TypeSearch } from '@/shared/enums/type-search';
import { BonSortieRequest } from '@/shared/classes/bon-sortie-request';
import { OperationType } from '@/shared/enums/operation-type';
import { BonSortieValidator } from '@/validators/bon-sortie-validator';
import { StateService } from '@/state/state-service';
import { catchError, firstValueFrom, of } from 'rxjs';
import { PersonnelService } from '@/services/personnel/personnel-service';
import { initObjectPersonnel, Personnel } from '@/models/personnel';
import { BonSortiePrintRequest } from '@/shared/classes/requests/bon-sortie-print-request';
import { TypePersonnel } from '@/shared/enums/type-personnel';
import { initRole, Role } from '@/shared/classes/role';
import { PermissionService } from '@/shared/services/permission-service';
import { Permission } from '@/shared/classes/other/permissions';

export function sortBonSortieByDateDesc(list: BonSortie[]): BonSortie[] {
    const getTime = (date: Date | null | undefined): number => {
        if (!date) {
            return 0;
        }
        const time = new Date(date).getTime();
        return Number.isNaN(time) ? 0 : time;
    };
    return [...list].sort((a, b) =>
        (getTime(b.dateOperation) - getTime(a.dateOperation)) ||
        String(b.codeSortie ?? '').localeCompare(String(a.codeSortie ?? ''))
    );
}

@Component({
    selector: 'app-bon-sortie-component',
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
        SelectModule,
        DatePickerModule,
        MessageModule,
        InputTextModule
    ],
    templateUrl: './bon-sortie-component.html',
    styleUrl: './bon-sortie-component.scss'
})
export class BonSortieComponent implements OnInit {
    commercialDesignationSearch: string = '';
    personnelCreationId: number | null = null;
    isValid: boolean = false;
    listStock: Stock[] = [];
    listBonSortieFixe: BonSortie[] = [];
    listBonSortie: BonSortie[] = [];
    listDetailBonSortie: DetailBonSortie[] = [];
    bonSortie: BonSortie = initObjectBonSortie();
    selectedBonSortie!: BonSortie;
    detailBonSortie: DetailBonSortie = initObjectDetailBonSortie();
    stock: Stock = initObjectStock();
    mapOfStock: Map<number, string> = new Map<number, string>();
    mapOfPersonnel: Map<number, string> = new Map<number, string>();
    listPersonnel: Personnel[] = [];
    dialogSupprimer: boolean = false;
    dialogSupprimerDetBonSortie: boolean = false;
    dialogAjouter: boolean = false;
    dialogConsulter: boolean = false;
    dateDebutConsulter: Date | null = null;
    dateFinConsulter: Date | null = null;
    commercialIdConsulter: bigint = 0n;
    stockIdConsulter: number = 0;
    listStockConsulter: { id: number; designation: string }[] = [];
    submitted: boolean = false;
    formGroup!: FormGroup;
    utilisateurConnecte!: Personnel;
    role: Role = initRole();
    msg = APP_MESSAGES;
    readonly BigInt = BigInt; // Expose BigInt to template

    constructor(
        private stockService: StockService,
        private bonSortieService: BonSortieService,
        private personnelService: PersonnelService,
        private stateService: StateService,
        private formBuilder: FormBuilder,
        private messageService: MessageService,
        private loadingService: LoadingService,
        private permissionService: PermissionService
    ) {}

    ngOnInit(): void {
        this.checkPermissions();
        this.commercialDesignationSearch = '';
        this.personnelCreationId = this.stateService.getState().user?.id || null;
        this.search();
        this.getAllPersonnel();
        this.getAllStock();
        this.initFormGroup();
    }

    clear(table: Table) {
        table.clear();
    }

    private checkPermissions(): void {
        const { personnel, role } = this.permissionService.getCurrentUserRole(Permission.ALL);
        this.utilisateurConnecte = personnel;
        this.role = role;
    }

    onGlobalFilter(table: Table, event: Event) {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    searchByCommercial() {
        if (this.commercialDesignationSearch && this.commercialDesignationSearch.length > 0) {
            this.listBonSortie = this.listBonSortieFixe.filter((x) => x.commercialDesignation.toLocaleLowerCase().includes(this.commercialDesignationSearch.toLocaleLowerCase().trim()));
        } else {
            this.setListFixToTemp();
        }
    }

    setListFixToTemp() {
        this.checkIfListIsNull();
        this.listBonSortieFixe = this.sortBonSortieList(this.listBonSortieFixe);
        this.listBonSortie = [...this.listBonSortieFixe];
    }

    private sortBonSortieList(list: BonSortie[]): BonSortie[] {
        return sortBonSortieByDateDesc(list);
    }

    canModifyRepertoire(bonSortie: BonSortie | null | undefined): boolean {
        if (!bonSortie) {
            return false;
        }
        return areInTheSameDay(this.role, new Date(bonSortie.dateOperation), new Date(), false);
    }

    initFormGroup() {
        this.formGroup = this.formBuilder.group(
            {
                codeSortie: [{ value: '', disabled: true }],
                dateOperation: [new Date(), [Validators.required]],
                commercialId: [BigInt(0), [Validators.required, Validators.min(1)]],
                stockId: [BigInt(0)],
                qteStock: [{ value: 0, disabled: true }],
                qteSortie: [null],
                mnt: [{ value: 0, disabled: true }]
            },
            { validators: [BonSortieValidator({ getListDetailBonSortie: () => this.listDetailBonSortie })] }
        );
    }

    recalculerMnt(): void {
        const mnt = calculerTotalBonSortie(this.listDetailBonSortie);
        this.formGroup.get('mnt')?.setValue(mnt);
        this.bonSortie.mnt = mnt;
    }

    search() {
        this.getAllBonSortie();
    }

    getAllBonSortie(): void {
        this.listBonSortieFixe = [];
        this.listBonSortie = [];
        this.bonSortieService.getAll().subscribe({
            next: (data: BonSortie[]) => {
                this.listBonSortieFixe = data;
                this.setListFixToTemp();
            },
            error: (error: any) => {
                console.error(error);
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    getAllPersonnel(): void {
        this.listPersonnel = [];
        let personnelSearch: Personnel = initObjectSearch(false, false, TypeSearch.Personnel);

        this.personnelService.getAllExceptAdmin(personnelSearch).subscribe({
            next: (data: Personnel[]) => {
                let initPersonnel: Personnel = initObjectPersonnel();
                initPersonnel.id = BigInt(0);
                const commerciaux = data.filter((personnel: Personnel) => personnel.typePersonnel === TypePersonnel.COMMERCIAL_EXTERNE);
                this.listPersonnel = [initPersonnel, ...commerciaux];
                this.mapOfPersonnel = arrayToMap(this.listPersonnel, 'id', ['designation'], ['']);
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    getAllStock(): void {
        this.listStock = [];
        let stockSearch: Stock = initObjectSearch(false, false, TypeSearch.Stock);

        this.stockService.search(stockSearch).subscribe({
            next: (data: Stock[]) => {
                let initStock: Stock = initObjectStock();
                initStock.id = BigInt(0);
                this.listStock = [initStock, ...data];
                this.mapOfStock = arrayToMap(this.listStock, 'id', ['designation'], ['']);
            },
            error: (error: any) => {
                console.error(error);
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    onChangeIdStock() {
        if (this.formGroup.get('stockId')?.value > BigInt(0)) {
            this.isValid = false;
            this.stock = initObjectStock();
            let isExistStock: boolean = false;

            this.listDetailBonSortie.forEach((detailBonSortie: DetailBonSortie) => {
                if (detailBonSortie.stockId === this.formGroup.get('stockId')?.value) {
                    isExistStock = true;

                    this.formGroup.patchValue({
                        stockId: BigInt(0)
                    });

                    return;
                }
            });

            if (!isExistStock) {
                this.stock = this.listStock.find((stock: Stock) => stock.id === this.formGroup.get('stockId')?.value) || initObjectStock();
                this.formGroup.patchValue({
                    qteStock: this.stock.qteStockImport,
                    qteSortie: null
                });

                this.formGroup.get('qteStock')?.disable();
                this.isValid = true;
            }
        }
    }

    getDesignationPersonnel(id: number) {
        return getElementFromMap(this.mapOfPersonnel, id);
    }

    initDetailBonSortieFormInformation() {
        this.stock = initObjectStock();
        this.formGroup.patchValue({
            stockId: BigInt(0),
            qteStock: 0,
            qteSortie: null
        });
        this.formGroup.get('qteStock')?.disable();
    }

    recuppererDetailBonSortie(operation: number, detailBonSortieEdit: DetailBonSortie) {
        if (detailBonSortieEdit && detailBonSortieEdit.stockId) {
            this.detailBonSortie = structuredClone(detailBonSortieEdit);
            if (operation === 1) {
                this.openCloseDialogAjouter(true);
            } else if (operation === 2) {
                this.openCloseDialogSupprimerDetBonSortie(true);
            }
        }
    }

    disbledAjouterDetailBonSortie() {
        return this.formGroup.get('stockId')?.value === null || this.formGroup.get('stockId')?.value === BigInt(0) || this.formGroup.get('qteSortie')?.value === null || this.formGroup.get('stockId')?.value === 0;
    }

    validerDetailBonSortie() {
        if (this.formGroup.get('stockId')?.value > BigInt(0) && this.formGroup.get('qteSortie')?.value !== null && this.formGroup.get('qteSortie')?.value > 0) {
            let detailBonSortie: DetailBonSortie = initObjectDetailBonSortie();
            detailBonSortie.stockId = this.formGroup.get('stockId')?.value;
            detailBonSortie.qteSortie = this.formGroup.get('qteSortie')?.value || 0;
            detailBonSortie.mntProduit = this.stock?.pvttc ?? 0;
            detailBonSortie.total = detailBonSortie.qteSortie * detailBonSortie.mntProduit;

            let stock: Stock = this.listStock.find((stock: Stock) => stock.id === this.formGroup.get('stockId')?.value) || initObjectStock();
            detailBonSortie.stock = stock;
            detailBonSortie.stockQteFacturer = stock.qteStock;
            detailBonSortie.stockQteStockImport = stock.qteStockImport;
            detailBonSortie.stockPvttc = stock.pvttc;
            detailBonSortie.stockDesignation = stock.designation;

            this.listDetailBonSortie.push(detailBonSortie);
            this.recalculerMnt();

            this.initDetailBonSortieFormInformation();
        }
    }

    supprimerDetailBonSortie() {
        this.listDetailBonSortie = this.listDetailBonSortie.filter((detailBonSortie: DetailBonSortie) => detailBonSortie.stockId !== this.detailBonSortie.stockId);
        this.recalculerMnt();
        this.formGroup.updateValueAndValidity();
        this.openCloseDialogSupprimerDetBonSortie(false);
    }

    openCloseDialogAjouter(openClose: boolean): void {
        this.dialogAjouter = openClose;
    }

    openCloseDialogSupprimer(openClose: boolean): void {
        this.dialogSupprimer = openClose;
    }

    openCloseDialogSupprimerDetBonSortie(openClose: boolean): void {
        this.dialogSupprimerDetBonSortie = openClose;
    }

    async viderAjouter() {
        this.openCloseDialogAjouter(true);
        this.submitted = false;
        this.listDetailBonSortie = [];
        this.bonSortie = initObjectBonSortie();
        await this.generateNumBonSortie(this.bonSortie);
        this.initFormGroup();
        this.recalculerMnt();

        this.formGroup.patchValue({
            codeSortie: this.bonSortie.codeSortie
        });
        this.formGroup.get('codeSortie')?.disable();
    }

    getDesignation(id: number): string {
        return getElementFromMap(this.mapOfStock, id);
    }

    recupperer(operation: number, bonSortieEdit: BonSortie) {
        if (bonSortieEdit && bonSortieEdit.id) {
            if (operation === 1) {
                this.bonSortieService.getByIdRequest(bonSortieEdit.id).subscribe({
                    next: (data: BonSortieRequest) => {
                        this.bonSortie = data.bonSortie;
                        this.listDetailBonSortie = data.detailBonSorties;

                        this.formGroup.patchValue({
                            codeSortie: this.bonSortie.codeSortie,
                            dateOperation: new Date(this.bonSortie.dateOperation),
                            commercialId: this.bonSortie.commercialId,
                            stockId: BigInt(0),
                            qteStock: 0,
                            qteSortie: null
                        });
                        this.formGroup.get('qteStock')?.disable();
                        this.formGroup.updateValueAndValidity();
                        this.recalculerMnt();

                        this.openCloseDialogAjouter(true);
                    },
                    error: (error: any) => {
                        console.error(error);
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            } else if (operation === 2) {
                this.bonSortie = structuredClone(bonSortieEdit);
                this.openCloseDialogSupprimer(true);
            }
        } else {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
        }
    }

    imprimer(bonSortie: BonSortie): void {
        if (!bonSortie || !bonSortie.id) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
            return;
        }

        this.loadingService.show();
        this.bonSortieService.imprimerBonSortie(bonSortie.id).subscribe({
            next: (data) => {
                this.openPdfBlob(data);
            },
            error: (err) => {
                console.log(err);
                this.loadingService.hide();
                this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    openCloseDialogConsulter(openClose: boolean): void {
        if (openClose) {
            this.dateDebutConsulter = null;
            this.dateFinConsulter = null;
            this.commercialIdConsulter = 0n;
            this.stockIdConsulter = 0;
            this.listStockConsulter = [
                { id: 0, designation: this.msg.components.bonSortie.imprimer.resumeProduit },
                { id: -1, designation: this.msg.components.bonSortie.imprimer.allProduits },
                ...this.listStock
                    .filter((stock: Stock) => stock.id !== null && Number(stock.id) > 0)
                    .map((stock: Stock) => ({ id: Number(stock.id), designation: stock.designation }))
            ];
        }
        this.dialogConsulter = openClose;
    }

    consulter(): void {
        if (Number(this.commercialIdConsulter) <= 0) {
            this.messageService.add({
                severity: 'error',
                summary: this.msg.summary.labelError,
                detail: this.msg.components.bulletinPai.errors.commercialIdRequired
            });
            return;
        }

        const request: BonSortiePrintRequest = {
            dateDebut: this.dateDebutConsulter ? toLocalDate(mapToDateTimeBackEnd(this.dateDebutConsulter)) : null,
            dateFin: this.dateFinConsulter ? toLocalDate(mapToDateTimeBackEnd(this.dateFinConsulter)) : null,
            personnelId: Number(this.commercialIdConsulter),
            stockId: this.stockIdConsulter
        };

        this.loadingService.show();
        this.bonSortieService.imprimerEtat(request).subscribe({
            next: (data) => {
                this.openPdfBlob(data);
            },
            error: (err) => {
                console.log(err);
                this.loadingService.hide();
                this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    private openPdfBlob(data: any): void {
        const file = new Blob([data], { type: 'application/pdf' });
        const fileURL = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = fileURL;
        a.target = '_blank';
        a.click();
    }

    updateList(bonSortie: BonSortie, list: BonSortie[], operationType: OperationType, id?: bigint): BonSortie[] {
        if (operationType === OperationType.ADD) {
            list = [...list, bonSortie];
        } else if (operationType === OperationType.MODIFY) {
            let index = list.findIndex((x) => x.id === bonSortie.id);
            if (index > -1) {
                list[index] = bonSortie;
            }
        } else if (operationType === OperationType.DELETE) {
            list = list.filter((x) => x.id !== id);
        }
        return list;
    }

    checkIfListIsNull() {
        if (null == this.listBonSortieFixe) {
            this.listBonSortieFixe = [];
        }
        if (null == this.listBonSortie) {
            this.listBonSortie = [];
        }
    }

    public calculerMontant(listDetailBonSortie: DetailBonSortie[]): number {
        return calculerTotalBonSortie(listDetailBonSortie);
    }

    async generateNumBonSortie(bonSortie: BonSortie) {
        let num: number = 0;
        num = await this.getLastNumBonSortie(bonSortie);

        let codbl = num + '';
        let codeSortie = '';
        if (codbl.length == 1) {
            codeSortie = 'S000' + num;
        } else if (codbl.length == 2) {
            codeSortie = 'S00' + num;
        }
        if (codbl.length >= 3) {
            codeSortie = 'S0' + num;
        }

        bonSortie.numSortie = num;
        bonSortie.codeSortie = codeSortie;

        return codeSortie;
    }

    async getLastNumBonSortie(bonSortie: BonSortie): Promise<number> {
        try {
            const existsObservable = this.bonSortieService.getLastNumBonSortie(bonSortie).pipe(
                catchError((error) => {
                    console.error('Error in absence existence observable:', error);
                    return of(1); // Gracefully handle observable errors by returning false
                })
            );
            return await firstValueFrom(existsObservable);
        } catch (error) {
            console.error('Unexpected error checking if absence exists:', error);
            return 1;
        }
    }

    mapFormGroupToObject(formGroup: FormGroup, bonSortie: BonSortie): BonSortie {
        bonSortie.dateOperation = mapToDateTimeBackEnd(formGroup.get('dateOperation')?.value);
        bonSortie.codeSortie = formGroup.get('codeSortie')?.value;
        bonSortie.commercialId = formGroup.get('commercialId')?.value;
        bonSortie.mnt = this.calculerMontant(this.listDetailBonSortie);

        return bonSortie;
    }

    async miseAjour(): Promise<void> {
        this.submitted = true;
        this.loadingService.show();
        this.recalculerMnt();
        let bonSortieEdit: BonSortie = { ...this.bonSortie };
        this.mapFormGroupToObject(this.formGroup, bonSortieEdit);
        let trvErreur = false; // await this.checkIfExists(bonSortieEdit);

        if (!trvErreur) {
            this.bonSortie = this.mapFormGroupToObject(this.formGroup, this.bonSortie);

            let bonSortieRequest: BonSortieRequest = { bonSortie: { ...this.bonSortie }, detailBonSorties: this.listDetailBonSortie };

            if (this.bonSortie.id) {
                this.bonSortieService.update(this.bonSortie.id, bonSortieRequest).subscribe({
                    next: (data) => {
                        this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, detail: this.msg.messages.messageUpdateSuccess });
                        this.listDetailBonSortie = [];
                        this.checkIfListIsNull();
                        this.listBonSortieFixe = this.updateList(data, this.listBonSortieFixe, OperationType.MODIFY);
                        this.setListFixToTemp();
                        this.openCloseDialogAjouter(false);
                    },
                    error: (err) => {
                        console.log(err);
                        this.loadingService.hide();
                        this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            } else {
                bonSortieRequest.bonSortie.personnelId = BigInt(this.personnelCreationId || 0);
                this.bonSortieService.create(bonSortieRequest).subscribe({
                    next: (data: BonSortie) => {
                        this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, detail: this.msg.messages.messageAddSuccess });

                        this.listDetailBonSortie = [];
                        this.checkIfListIsNull();
                        this.listBonSortieFixe = this.updateList(data, this.listBonSortieFixe, OperationType.ADD);
                        this.setListFixToTemp();
                        this.openCloseDialogAjouter(false);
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
        } else {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: `${this.msg.components.stock.label} ${this.msg.messages.messageExistDeja}` });
            this.loadingService.hide();
        }
    }

    supprimer(): void {
        if (this.bonSortie && this.bonSortie.id) {
            this.loadingService.show();
            let id = this.bonSortie.id;
            this.bonSortieService.delete(this.bonSortie.id).subscribe({
                next: (data) => {
                    this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, detail: this.msg.messages.messageDeleteSuccess });

                    this.checkIfListIsNull();
                    this.listBonSortieFixe = this.updateList(initObjectBonSortie(), this.listBonSortieFixe, OperationType.DELETE, id);
                    this.setListFixToTemp();
                    this.bonSortie = initObjectBonSortie();
                },
                error: (err) => {
                    console.log(err);
                    this.loadingService.hide();
                    this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
                },
                complete: () => {
                    this.loadingService.hide();
                }
            });
        } else {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageErrorProduite });
        }

        this.openCloseDialogSupprimer(false);
    }
}
