import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { AuthSecurityService } from '@/state/auth-security-service';
import { StateService } from '@/state/state-service';
import { Permission } from '@/shared/classes/other/permissions';
import { hasPermission } from '@/shared/classes/generic-methods';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        <ng-container *ngFor="let item of model; let i = index">
            <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>
            <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul> `
})
export class AppMenu implements OnInit {
    model: MenuItem[] = [];
    private readonly authService = inject(AuthSecurityService);
    private readonly stateService = inject(StateService);
    private readonly router = inject(Router);
    private permissions: string[] = [];
    msg = APP_MESSAGES;

    logout(): void {
        this.authService.logout();
        this.router.navigate(['/login']);
    }

    /*hasPermission(permissions: string[]): boolean {
        return permissions.some((permission) => this.permissions.includes(permission)) || this.permissions.includes(Permission.ALL);
    }*/

    ngOnInit() {
        this.permissions = this.stateService.getState().user?.permissions ?? [];
        this.model = [
            {
                label: '',
                items: [{ label: this.msg.menu.acceuil, icon: 'pi pi-fw pi-home', routerLink: ['/'] }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.parametrage, icon: 'pi pi-fw pi-cog', routerLink: ['/parametrage'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.repertoire,
                        icon: 'pi pi-fw pi-user',
                        routerLink: ['/repertoire'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_REPERTOIRE, Permission.AJOUTER_REPERTOIRE, Permission.MODIFIER_REPERTOIRE, Permission.SUPPRIMER_REPERTOIRE])
                    }
                ]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.transport,
                        icon: 'pi pi-fw pi-truck',
                        routerLink: ['/transport'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_TRANSPORT, Permission.AJOUTER_TRANSPORT, Permission.MODIFIER_TRANSPORT, Permission.SUPPRIMER_TRANSPORT])
                    }
                ]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.stock,
                        icon: 'pi pi-fw pi-box',
                        routerLink: ['/stock'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_STOCK, Permission.AJOUTER_STOCK, Permission.MODIFIER_STOCK, Permission.SUPPRIMER_STOCK])
                    }
                ]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.stockDepot, icon: 'pi pi-fw pi-box', routerLink: ['/stock-depot'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.achatSimple, icon: 'pi pi-fw pi-cart-plus', routerLink: ['/achat-simple'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.achatFacture, icon: 'pi pi-fw pi-bookmark', routerLink: ['/achat-facture'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.livraison,
                        icon: 'pi pi-fw pi-truck',
                        routerLink: ['/livraison'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_LIVRAISON, Permission.AJOUTER_LIVRAISON, Permission.MODIFIER_LIVRAISON, Permission.SUPPRIMER_LIVRAISON])
                    }
                ]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.facture,
                        icon: 'pi pi-fw pi-file',
                        routerLink: ['/facture'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_FACTURE, Permission.AJOUTER_FACTURE, Permission.MODIFIER_FACTURE, Permission.SUPPRIMER_FACTURE])
                    }
                ]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.bonSortie, icon: 'pi pi-fw pi-truck', routerLink: ['/bon-sortie'], visible: true }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.achatEtranger, icon: 'pi pi-fw pi-briefcase', routerLink: ['/achat-etranger'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.comptabilite, icon: 'pi pi-fw pi-globe', routerLink: ['/comptabilite'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.statistiques, icon: 'pi pi-fw pi-chart-bar', routerLink: ['/statistique'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [
                    {
                        label: this.msg.menu.entretien,
                        icon: 'pi pi-fw pi-bookmark',
                        routerLink: ['/entretien'],
                        visible: hasPermission(this.permissions, [Permission.ALL, Permission.CONSULTER_ENTRETIEN, Permission.AJOUTER_ENTRETIEN, Permission.MODIFIER_ENTRETIEN, Permission.SUPPRIMER_ENTRETIEN])
                    }
                ]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.absence, icon: 'pi pi-fw pi-clock', routerLink: ['/absence'], visible: hasPermission(this.permissions, [Permission.ALL]) }]
            },
            {
                label: '',
                items: [{ label: this.msg.menu.deconnexion, icon: 'pi pi-fw pi-sign-out', command: () => this.logout() }]
            }
            /* {
                label: 'UI Components',
                items: [
                    { label: 'Form Layout', icon: 'pi pi-fw pi-id-card', routerLink: ['/uikit/formlayout'] },
                    { label: 'Input', icon: 'pi pi-fw pi-check-square', routerLink: ['/uikit/input'] },
                    { label: 'Button', icon: 'pi pi-fw pi-mobile', class: 'rotated-icon', routerLink: ['/uikit/button'] },
                    { label: 'Table', icon: 'pi pi-fw pi-table', routerLink: ['/uikit/table'] },
                    { label: 'List', icon: 'pi pi-fw pi-list', routerLink: ['/uikit/list'] },
                    { label: 'Tree', icon: 'pi pi-fw pi-share-alt', routerLink: ['/uikit/tree'] },
                    { label: 'Panel', icon: 'pi pi-fw pi-tablet', routerLink: ['/uikit/panel'] },
                    { label: 'Overlay', icon: 'pi pi-fw pi-clone', routerLink: ['/uikit/overlay'] },
                    { label: 'Media', icon: 'pi pi-fw pi-image', routerLink: ['/uikit/media'] },
                    { label: 'Menu', icon: 'pi pi-fw pi-bars', routerLink: ['/uikit/menu'] },
                    { label: 'Message', icon: 'pi pi-fw pi-comment', routerLink: ['/uikit/message'] },
                    { label: 'File', icon: 'pi pi-fw pi-file', routerLink: ['/uikit/file'] },
                    { label: 'Chart', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/uikit/charts'] },
                    { label: 'Timeline', icon: 'pi pi-fw pi-calendar', routerLink: ['/uikit/timeline'] },
                    { label: 'Misc', icon: 'pi pi-fw pi-circle', routerLink: ['/uikit/misc'] }
                ]
            },
            {
                label: 'Pages',
                icon: 'pi pi-fw pi-briefcase',
                routerLink: ['/pages'],
                items: [
                    {
                        label: 'Landing',
                        icon: 'pi pi-fw pi-globe',
                        routerLink: ['/landing']
                    },
                    {
                        label: 'Auth',
                        icon: 'pi pi-fw pi-user',
                        items: [
                            {
                                label: 'Login',
                                icon: 'pi pi-fw pi-sign-in',
                                routerLink: ['/auth/login']
                            },
                            {
                                label: 'Error',
                                icon: 'pi pi-fw pi-times-circle',
                                routerLink: ['/auth/error']
                            },
                            {
                                label: 'Access Denied',
                                icon: 'pi pi-fw pi-lock',
                                routerLink: ['/auth/access']
                            }
                        ]
                    },
                    {
                        label: 'Crud',
                        icon: 'pi pi-fw pi-pencil',
                        routerLink: ['/pages/crud']
                    },
                    {
                        label: 'Not Found',
                        icon: 'pi pi-fw pi-exclamation-circle',
                        routerLink: ['/pages/notfound']
                    },
                    {
                        label: 'Empty',
                        icon: 'pi pi-fw pi-circle-off',
                        routerLink: ['/pages/empty']
                    }
                ]
            },
            {
                label: 'Hierarchy',
                items: [
                    {
                        label: 'Submenu 1',
                        icon: 'pi pi-fw pi-bookmark',
                        items: [
                            {
                                label: 'Submenu 1.1',
                                icon: 'pi pi-fw pi-bookmark',
                                items: [
                                    { label: 'Submenu 1.1.1', icon: 'pi pi-fw pi-bookmark' },
                                    { label: 'Submenu 1.1.2', icon: 'pi pi-fw pi-bookmark' },
                                    { label: 'Submenu 1.1.3', icon: 'pi pi-fw pi-bookmark' }
                                ]
                            },
                            {
                                label: 'Submenu 1.2',
                                icon: 'pi pi-fw pi-bookmark',
                                items: [{ label: 'Submenu 1.2.1', icon: 'pi pi-fw pi-bookmark' }]
                            }
                        ]
                    },
                    {
                        label: 'Submenu 2',
                        icon: 'pi pi-fw pi-bookmark',
                        items: [
                            {
                                label: 'Submenu 2.1',
                                icon: 'pi pi-fw pi-bookmark',
                                items: [
                                    { label: 'Submenu 2.1.1', icon: 'pi pi-fw pi-bookmark' },
                                    { label: 'Submenu 2.1.2', icon: 'pi pi-fw pi-bookmark' }
                                ]
                            },
                            {
                                label: 'Submenu 2.2',
                                icon: 'pi pi-fw pi-bookmark',
                                items: [{ label: 'Submenu 2.2.1', icon: 'pi pi-fw pi-bookmark' }]
                            }
                        ]
                    }
                ]
            },
            {
                label: 'Get Started',
                items: [
                    {
                        label: 'Documentation',
                        icon: 'pi pi-fw pi-book',
                        routerLink: ['/documentation']
                    },
                    {
                        label: 'View Source',
                        icon: 'pi pi-fw pi-github',
                        url: 'https://github.com/primefaces/sakai-ng',
                        target: '_blank'
                    }
                ]
            } */
        ];
    }
}
