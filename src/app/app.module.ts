import { BrowserModule } from '@angular/platform-browser';
import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NavigationComponent } from './navigation/navigation.component';
import { LayoutModule } from '@angular/cdk/layout';
import { TabsComponent } from './tabs/tabs.component';
import { InfotabComponent } from './infotab/infotab.component';
import { SearchtabComponent } from './searchtab/searchtab.component';
import { MapComponent } from './map/map.component';
import { AccountsComponent } from './accounts/accounts.component';
import { ImperviousComponent } from './impervious/impervious.component';
import { ImperviousTableComponent } from './impervious-table/impervious-table.component';
import { ApportionmentsComponent } from './apportionments/apportionments.component';
import { ApportionmentsTableComponent } from './apportionments-table/apportionments-table.component';
import { CreditsComponent } from './credits/credits.component';
import { CreditsTableComponent } from './credits-table/credits-table.component';
import { JournalsComponent } from './journals/journals.component';
import { JournalsTableComponent } from './journals-table/journals-table.component';
import { LogsComponent } from './logs/logs.component';
import { LogsTableComponent } from './logs-table/logs-table.component';
import { DialogComponent } from './dialog/dialog.component';
import { DialogHostComponent } from './dialog/dialog-host.component';
import './calcite-components';
import { ImperviousUpdateFormComponent } from './impervious-update-form/impervious-update-form.component';
import { ReactiveFormsModule, FormsModule  } from '@angular/forms';
import { CalciteValueAccessorDirective } from './calcite-value-accessor.directive';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { JournalFormComponent } from './journal-form/journal-form.component';
import { ApportionmentFormComponent } from './apportionment-form/apportionment-form.component';
import { CreditFormComponent } from './credit-form/credit-form.component';
import { ApportionmentUpdateFormComponent } from './apportionment-update-form/apportionment-update-form.component';
import { ApportionmentDialogComponent } from './apportionment-dialog/apportionment-dialog.component';
import { ApportionmentSearchComponent } from './apportionment-search/apportionment-search.component';
import { BillingComponent } from './billing/billing.component';
import { BillingServiceTableComponent } from './billing-service-table/billing-service-table.component';
import { AccountFormComponent } from './account-form/account-form.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { AccountListTableComponent } from './account-list-table/account-list-table.component';
import { ImperviousGisTableComponent } from './impervious-gis-table/impervious-gis-table.component';

@NgModule({ declarations: [
        AppComponent,
        MapComponent,
        NavigationComponent,
        TabsComponent,
        InfotabComponent,
        SearchtabComponent,
        AccountsComponent,
        ImperviousComponent,
        ImperviousTableComponent,
        ApportionmentsComponent,
        ApportionmentsTableComponent,
        CreditsComponent,
        CreditsTableComponent,
        JournalsComponent,
        JournalsTableComponent,
        LogsComponent,
        LogsTableComponent,
        DialogComponent,
        DialogHostComponent,
        ImperviousUpdateFormComponent,
        JournalFormComponent,
        ApportionmentFormComponent,
        CreditFormComponent,
        ApportionmentUpdateFormComponent,
        ApportionmentDialogComponent,
        ApportionmentSearchComponent,
        BillingComponent,
        BillingServiceTableComponent,
        AccountFormComponent,
        ConfirmDialogComponent,
        AccountListTableComponent,
        ImperviousGisTableComponent
    ],
    bootstrap: [AppComponent], imports: [BrowserModule,
        AppRoutingModule,
        BrowserAnimationsModule,
        LayoutModule,
        ReactiveFormsModule,
        CalciteValueAccessorDirective,
        FormsModule],
    providers: [provideHttpClient(withXhr(), withInterceptorsFromDi())],
    schemas: [CUSTOM_ELEMENTS_SCHEMA] })
export class AppModule {}
