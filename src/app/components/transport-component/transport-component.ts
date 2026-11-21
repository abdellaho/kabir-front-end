import { initObjectPersonnel, Personnel } from '@/models/personnel';
import { initObjectRepertoire, Repertoire } from '@/models/repertoire';
import { Ville } from '@/models/ville';
import { PersonnelService } from '@/services/personnel/personnel-service';
import { RepertoireService } from '@/services/repertoire/repertoire-service';
import { VilleService } from '@/services/ville/ville-service';
import { OperationType } from '@/shared/enums/operation-type';
import { filteredTypeRepertoire, typeImprimerRepertoirePharmacie, typeImprimerRepertoireRevendeur } from '@/shared/enums/type-repertoire';
import { LoadingService } from '@/shared/services/loading-service';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MenuItem, MessageService } from 'primeng/api';
import { SplitButtonModule } from 'primeng/splitbutton';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { FloatLabelModule } from 'primeng/floatlabel';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { Table, TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { catchError, firstValueFrom, of } from 'rxjs';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { MessageModule } from 'primeng/message';
import { TransportValidator } from '@/validators/transport-validator';
import { areInTheSameDay, arrayToMap, getElementFromMap } from '@/shared/classes/generic-methods';
import { CommonSearchModel, initCommonSearchModel } from '@/search/common-search-model';
import { initValidationResponse, ValidationResponse } from '@/shared/classes/responses/repertoire-validation-response';
import { Ripple } from 'primeng/ripple';
import { initRole, Role } from '@/shared/classes/role';
import { Permission } from '@/shared/classes/other/permissions';
import { PermissionService } from '@/shared/services/permission-service';

@Component({
    selector: 'app-transport-component',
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
        MessageModule,
        SelectModule,
        SplitButtonModule,
        Ripple
    ],
    templateUrl: './transport-component.html',
    styleUrl: './transport-component.scss'
})
export class TransportComponent {
    //Buttons ---> Ajouter + Rexchercher + Actualiser + Archiver + Corbeille
    //Tableau ---> Type(Pharmacie + Revendeur + Transport)* + Designation* + Ville* + ICE + Tel 1 + Tel2 + Tel 3 + Commercial + Commentaire + nbrBl
    //Ajouter ---> Type* + Designation* + Ville* + Tel 1 + Tel2 + Tel 3 + ICE + Commentaire(Observation) + Commercial + Plafond

    utilisateurConnecte!: Personnel;
    printItems: MenuItem[] = [];
    typeRepertoireImprim: number = 1;
    typeRepertoireImprimPharmacie: { label: string; value: number }[] = [];

    repertoireInputSearch: string = '';
    personnelIdSearch: bigint = BigInt(0);
    typeOfList: number = 0;
    typeRepertoire: { label: string; value: number }[] = filteredTypeRepertoire;
    listVille: Ville[] = [];
    listPersonnel: Personnel[] = [];
    listPersonnelSearch: Personnel[] = [];
    listRepertoire: Repertoire[] = [];
    listRepertoireFixe: Repertoire[] = [];
    selectedRepertoire!: Repertoire;
    repertoire: Repertoire = initObjectRepertoire();
    mapOfPersonnels: Map<number, string> = new Map<number, string>();
    mapOfVilles: Map<number, string> = new Map<number, string>();
    dialogSupprimer: boolean = false;
    dialogAjouter: boolean = false;
    dialogArchiver: boolean = false;
    dialogCorbeille: boolean = false;
    dialogImprimer: boolean = false;
    dialogAnnulerArchiver: boolean = false;
    dialogAnnulerCorbeille: boolean = false;
    submitted: boolean = false;
    formGroup!: FormGroup;
    formGroupImprimer!: FormGroup;
    role: Role = initRole();
    msg = APP_MESSAGES;

    constructor(
        private villeService: VilleService,
        private personnelService: PersonnelService,
        private repertoireService: RepertoireService,
        private formBuilder: FormBuilder,
        private messageService: MessageService,
        private loadingService: LoadingService,
        private permissionService: PermissionService
    ) {}

    ngOnInit(): void {
        this.checkPermissions();
        this.repertoireInputSearch = '';
        this.personnelIdSearch = BigInt(0);
        this.typeOfList = 0;
        this.initPrintItems();
        this.search();
        this.getAllVille();
        this.getAllPersonnel();
        this.getAllPersonnelSearch();
        this.initFormGroup();
        this.initFormGroupImprimer();
    }

    private checkPermissions(): void {
        const { personnel, role } = this.permissionService.getCurrentUserRole(Permission.AJOUTER_TRANSPORT, Permission.MODIFIER_TRANSPORT, Permission.SUPPRIMER_TRANSPORT);
        this.utilisateurConnecte = personnel;
        this.role = role;
    }

    initPrintItems() {
        this.printItems = [{ label: `${this.msg.buttons.consulter} ${this.msg.buttons.transport}`, icon: 'pi pi-print', command: () => this.imprimerTransport() }];
    }

    clear(table: Table) {
        table.clear();
    }

    onGlobalFilter(table: Table, event: Event) {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    initFormGroup() {
        this.formGroup = this.formBuilder.group(
            {
                designation: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(70)]],
                tel1: ['', [Validators.maxLength(10)]],
                tel2: ['', [Validators.maxLength(10)]],
                tel3: ['', [Validators.maxLength(10)]]
            },
            { validators: [TransportValidator] }
        );
    }

    initFormGroupImprimer() {
        this.formGroupImprimer = this.formBuilder.group({
            villeId: [BigInt(0)],
            personnelId: [BigInt(0)],
            typeImprimRepertoire: [0]
        });
    }

    search() {
        if (this.typeOfList === 1) {
            this.getAllRepertoireArchive();
        } else if (this.typeOfList === 2) {
            this.getAllRepertoireCorbeille();
        } else {
            this.getAllRepertoire();
        }
    }

    archiveListe(): void {
        this.typeOfList = 1;
        this.search();
    }

    bloqueListe(): void {
        this.typeOfList = 2;
        this.search();
    }

    listOfAll(): void {
        this.typeOfList = 0;
        this.search();
    }

    initSearch(archiver: boolean, bloquer: boolean): Repertoire {
        let search: Repertoire = initObjectRepertoire();

        search.archiver = archiver;
        search.bloquer = bloquer;
        search.typeRepertoire = 3;

        return search;
    }

    getAllRepertoire(): void {
        let search: Repertoire = this.initSearch(false, false);
        this.repertoireService.search(search).subscribe({
            next: (data: Repertoire[]) => {
                this.listRepertoire = data;
                this.listRepertoireFixe = data;
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    getAllRepertoireArchive(): void {
        let search: Repertoire = this.initSearch(true, false);

        this.repertoireService.search(search).subscribe({
            next: (data: Repertoire[]) => {
                this.listRepertoire = data;
                this.listRepertoireFixe = data;
            },
            error: (error: any) => {
                console.error(error);
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    getAllRepertoireCorbeille(): void {
        let stockSearch: Repertoire = this.initSearch(false, true);

        this.repertoireService.search(stockSearch).subscribe({
            next: (data: Repertoire[]) => {
                this.listRepertoire = data;
                this.listRepertoireFixe = data;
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
        let search: Personnel = initObjectPersonnel();
        this.personnelService.getAllExceptAdmin(search).subscribe({
            next: (data: Personnel[]) => {
                const emptyPersonnel = initObjectPersonnel();
                emptyPersonnel.id = BigInt(0);
                this.listPersonnel = [emptyPersonnel, ...data];
                this.mapOfPersonnels = arrayToMap(data, 'id', ['designation'], ['']);
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    getAllPersonnelSearch(): void {
        let search: Personnel = initObjectPersonnel();
        this.personnelService.getAllExceptAdmin(search).subscribe({
            next: (data: Personnel[]) => {
                const emptyPersonnel = initObjectPersonnel();
                emptyPersonnel.id = BigInt(0);
                this.listPersonnelSearch = [emptyPersonnel, ...data];
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    getAllVille(): void {
        this.villeService.getVilles().subscribe({
            next: (data: Ville[]) => {
                this.listVille = data;
                this.mapOfVilles = arrayToMap(data, 'id', ['nomVille'], ['']);
            },
            error: (error: any) => {
                console.error(error);
            }
        });
    }

    onChangeIdPersonnelSearch() {
        if (this.personnelIdSearch === BigInt(0)) {
            this.listRepertoire = this.listRepertoireFixe;
        } else {
            this.listRepertoire = this.listRepertoireFixe.filter((repertoire: Repertoire) => {
                return repertoire.personnelId === this.personnelIdSearch;
            });
        }
    }

    filterByTypeText(text: string): number[] {
        const lower = text.toLowerCase();

        const matchedTypes = this.typeRepertoire.find((t) => t.label.toLowerCase().includes(lower));

        return matchedTypes ? [matchedTypes.value] : [];
    }

    searchByInputText() {
        if (this.repertoireInputSearch.length > 0) {
            let matchedTypes = this.filterByTypeText(this.repertoireInputSearch);
            this.listRepertoire = this.listRepertoireFixe.filter((repertoire: Repertoire) => {
                return (
                    repertoire.designation.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    matchedTypes.includes(repertoire.typeRepertoire) ||
                    repertoire.adresse.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.tel1.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.tel2.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.tel3.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.email.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.ice.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.adresse.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.ife.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.observation.toLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    repertoire.villeNomVille.toLocaleLowerCase().includes(this.repertoireInputSearch.toLowerCase()) ||
                    (repertoire.personnelDesignation ? repertoire.personnelDesignation.toLocaleLowerCase().includes(this.repertoireInputSearch.toLowerCase()) : false) ||
                    repertoire.nbrOperationClient.toString().includes(this.repertoireInputSearch.toLowerCase())
                );
            });
        } else {
            this.listRepertoire = this.listRepertoireFixe;
        }
    }

    openCloseDialogAjouter(openClose: boolean): void {
        this.dialogAjouter = openClose;
    }

    openCloseDialogSupprimer(openClose: boolean): void {
        this.dialogSupprimer = openClose;
    }

    openCloseDialogArchiver(openClose: boolean): void {
        this.dialogArchiver = openClose;
    }

    openCloseDialogCorbeille(openClose: boolean): void {
        this.dialogCorbeille = openClose;
    }

    openCloseDialogAnnulerArchiver(openClose: boolean): void {
        this.dialogAnnulerArchiver = openClose;
    }

    openCloseDialogAnnulerCorbeille(openClose: boolean): void {
        this.dialogAnnulerCorbeille = openClose;
    }

    openCloseDialogImprimer(openClose: boolean): void {
        this.dialogImprimer = openClose;
    }

    getNomVille(id: number) {
        return getElementFromMap(this.mapOfVilles, id);
    }

    getPersonnelName(id: number) {
        return getElementFromMap(this.mapOfPersonnels, id);
    }

    viderAjouter() {
        this.openCloseDialogAjouter(true);
        this.submitted = false;
        this.repertoire = initObjectRepertoire();
        this.initFormGroup();
    }

    recupperer(operation: number, repertoireEdit: Repertoire) {
        if (!repertoireEdit || !repertoireEdit.id) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
            return;
        }

        this.repertoire = repertoireEdit;

        // Non-admin users may only act on a transport on the day it was created.
        if (!this.canModifyRepertoire(this.repertoire)) {
            this.messageService.add({ severity: 'warn', summary: this.msg.summary.labelError, detail: this.msg.messages.messageAreNotInSameDay });
            return;
        }

        if (operation === 1) {
            this.formGroup.patchValue({
                designation: this.repertoire.designation,
                tel1: this.repertoire.tel1,
                tel2: this.repertoire.tel2,
                tel3: this.repertoire.tel3
            });

            this.openCloseDialogAjouter(true);
        } else if (operation === 2) {
            this.openCloseDialogSupprimer(true);
        } else if (operation === 3) {
            this.openCloseDialogArchiver(true);
        } else if (operation === 4) {
            if (!this.repertoire.canDelete) {
                this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
                return;
            }
            this.openCloseDialogCorbeille(true);
        } else if (operation === 5) {
            this.openCloseDialogAnnulerArchiver(true);
        } else if (operation === 6) {
            this.openCloseDialogAnnulerCorbeille(true);
        }
    }

    /**
     * Non-admin users may only act on a transport during the same day it was created
     * ({@code sysDate}). Admin users are never restricted.
     */
    canModifyRepertoire(repertoire: Repertoire | null | undefined): boolean {
        if (!repertoire) {
            return false;
        }
        return areInTheSameDay(this.role, new Date(repertoire.sysDate), new Date(), false);
    }

    /**
     * A transport can be deleted only when the backend allows it and the caller is
     * allowed to act on it (same day for non-admin users).
     */
    canDeleteRepertoire(repertoire: Repertoire | null | undefined): boolean {
        return !!repertoire && repertoire.canDelete && this.canModifyRepertoire(repertoire);
    }

    updateList(repertoire: Repertoire, list: Repertoire[], operationType: OperationType, id?: bigint): Repertoire[] {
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

    checkIfListIsNull() {
        if (null == this.listRepertoire) {
            this.listRepertoire = [];
        }
    }

    mapFormGroupToObject(formGroup: FormGroup, repertoire: Repertoire): Repertoire {
        repertoire.typeRepertoire = 3;
        repertoire.designation = formGroup.get('designation')?.value;
        repertoire.tel1 = formGroup.get('tel1')?.value;
        repertoire.tel2 = formGroup.get('tel2')?.value;
        repertoire.tel3 = formGroup.get('tel3')?.value;

        return repertoire;
    }

    async checkIfRepertoireExists(repertoire: Repertoire): Promise<ValidationResponse> {
        let validationResponse: ValidationResponse = initValidationResponse();
        try {
            const existsObservable = this.repertoireService.exist(repertoire).pipe(
                catchError((error) => {
                    console.error('Error in transport existence observable:', error);
                    return of(validationResponse); // Gracefully handle observable errors by returning false
                })
            );
            return await firstValueFrom(existsObservable);
        } catch (error) {
            console.error('Unexpected error checking if transport exists:', error);
            return validationResponse;
        }
    }

    async miseAjour(): Promise<void> {
        this.loadingService.show();
        let repertoireEdit: Repertoire = { ...this.repertoire };
        this.mapFormGroupToObject(this.formGroup, repertoireEdit);
        let repertoireSearch: Repertoire = { ...repertoireEdit };
        let validationResponse: ValidationResponse = await this.checkIfRepertoireExists(repertoireSearch);

        if (!validationResponse.exists) {
            this.mapFormGroupToObject(this.formGroup, this.repertoire);
            this.submitted = true;

            if (this.repertoire.id) {
                this.repertoireService.update(this.repertoire.id, this.repertoire).subscribe({
                    next: (data) => {
                        this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, closable: true, detail: this.msg.messages.messageUpdateSuccess });
                        this.checkIfListIsNull();
                        this.listRepertoire = this.updateList(data, this.listRepertoire, OperationType.MODIFY);
                        this.openCloseDialogAjouter(false);
                    },
                    error: (err) => {
                        console.log(err);
                        this.loadingService.hide();
                        this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            } else {
                this.repertoireService.create(this.repertoire).subscribe({
                    next: (data: Repertoire) => {
                        this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, closable: true, detail: this.msg.messages.messageAddSuccess });
                        this.checkIfListIsNull();
                        this.listRepertoire = this.updateList(data, this.listRepertoire, OperationType.ADD);
                        this.openCloseDialogAjouter(false);
                    },
                    error: (err) => {
                        console.log(err);
                        this.loadingService.hide();
                        this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.messages.messageError });
                    },
                    complete: () => {
                        this.loadingService.hide();
                    }
                });
            }
        } else {
            if (validationResponse.errors['designation']) {
                this.formGroup.get('designation')?.setErrors({ exist: true, message: validationResponse.errors['designation'] });
            }
            if (validationResponse.errors['tel1']) {
                this.formGroup.get('tel1')?.setErrors({ exist: true, message: validationResponse.errors['tel1'] });
            }
            if (validationResponse.errors['tel2']) {
                this.formGroup.get('tel2')?.setErrors({ exist: true, message: validationResponse.errors['tel2'] });
            }
            if (validationResponse.errors['tel3']) {
                this.formGroup.get('tel3')?.setErrors({ exist: true, message: validationResponse.errors['tel3'] });
            }
            this.formGroup.updateValueAndValidity();

            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: `${this.msg.components.repertoire.label} ${this.msg.messages.messageExistDeja}` });
            this.loadingService.hide();
        }
    }

    supprimer(): void {
        if (this.repertoire && this.repertoire.id) {
            this.loadingService.show();
            let id = this.repertoire.id;
            this.repertoireService.delete(this.repertoire.id).subscribe({
                next: (data) => {
                    this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, closable: true, detail: this.msg.messages.messageDeleteSuccess });
                    this.checkIfListIsNull();
                    this.listRepertoire = this.updateList(initObjectRepertoire(), this.listRepertoire, OperationType.DELETE, id);
                    this.repertoire = initObjectRepertoire();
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

    archiver(archiver: boolean): void {
        if (this.repertoire && this.repertoire.id) {
            this.loadingService.show();
            let id = this.repertoire.id;
            this.repertoire.archiver = archiver;

            this.repertoireService.update(this.repertoire.id, this.repertoire).subscribe({
                next: (data) => {
                    this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, closable: true, detail: this.msg.messages.messageSuccess });
                    this.checkIfListIsNull();
                    this.listRepertoire = this.updateList(initObjectRepertoire(), this.listRepertoire, OperationType.DELETE, id);
                    this.repertoire = initObjectRepertoire();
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

        if (archiver) {
            this.openCloseDialogArchiver(false);
        } else {
            this.openCloseDialogAnnulerArchiver(false);
        }
    }

    corbeille(corbeille: boolean): void {
        if (this.repertoire && this.repertoire.id) {
            this.loadingService.show();
            let id = this.repertoire.id;
            this.repertoire.bloquer = corbeille;

            if (corbeille) {
                this.repertoire.dateSuppression = new Date();
            } else {
                this.repertoire.dateSuppression = null;
            }

            this.repertoireService.update(this.repertoire.id, this.repertoire).subscribe({
                next: (data) => {
                    this.messageService.add({ severity: 'success', summary: this.msg.summary.labelSuccess, closable: true, detail: this.msg.messages.messageSuccess });
                    this.checkIfListIsNull();
                    this.listRepertoire = this.updateList(initObjectRepertoire(), this.listRepertoire, OperationType.DELETE, id);
                    this.repertoire = initObjectRepertoire();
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

        if (corbeille) {
            this.openCloseDialogCorbeille(false);
        } else {
            this.openCloseDialogAnnulerCorbeille(false);
        }
    }

    viderImprimer(typeRepertoire: number) {
        this.typeRepertoireImprim = typeRepertoire;
        typeRepertoire === 1 ? (this.typeRepertoireImprimPharmacie = typeImprimerRepertoirePharmacie) : (this.typeRepertoireImprimPharmacie = typeImprimerRepertoireRevendeur);
        this.initFormGroupImprimer();
        this.openCloseDialogImprimer(true);
    }

    imprimerTransport(): void {
        let commonSearchModel: CommonSearchModel = initCommonSearchModel();
        commonSearchModel.typeRepertoire = 3;

        this.repertoireService.imprimerTransport(commonSearchModel).subscribe({
            next: (data) => {
                const file = new Blob([data], { type: 'application/pdf' });
                const fileURL = URL.createObjectURL(file);
                var a = document.createElement('a');
                a.href = fileURL;
                a.target = '_blank';
                a.click();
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

    imprimer(): void {
        this.loadingService.show();

        let commonSearchModel: CommonSearchModel = initCommonSearchModel();

        commonSearchModel.typeRepertoire = this.typeRepertoireImprim;
        commonSearchModel.personnelId = this.formGroupImprimer.get('personnelId')?.value;
        commonSearchModel.typeImprimRepertoire = this.formGroupImprimer.get('typeImprimRepertoire')?.value;
        commonSearchModel.villeId = this.formGroupImprimer.get('villeId')?.value;

        if (commonSearchModel.typeImprimRepertoire === 10) {
            this.repertoireService.imprimerClientAdresse(commonSearchModel).subscribe({
                next: (data) => {
                    const file = new Blob([data], { type: 'application/pdf' });
                    const fileURL = URL.createObjectURL(file);
                    var a = document.createElement('a');
                    a.href = fileURL;
                    a.target = '_blank';
                    a.click();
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
            this.repertoireService.imprimer(commonSearchModel).subscribe({
                next: (data) => {
                    const file = new Blob([data], { type: 'application/pdf' });
                    const fileURL = URL.createObjectURL(file);
                    var a = document.createElement('a');
                    a.href = fileURL;
                    a.target = '_blank';
                    a.click();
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
    }
}
