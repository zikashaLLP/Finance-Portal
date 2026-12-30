import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import MainLayout from "../layouts/MainLayout";
import Transactions from "../../modules/transactions/pages/Transactions";
import PureGoldPage from "../../modules/gold/pages/PureGoldPage";
import OldGoldPage from "../../modules/gold/pages/OldGoldPage";
import GoldCoinsPage from "../../modules/gold/pages/GoldCoinsPage";
import SilverStockReport from "../../modules/reports/pages/SilverStockReport";
import PureSilverPage from "../../modules/silver/pages/PureSilverPage";
import OldSilverPage from "../../modules/silver/pages/OldSilverPage";
import SilverCoinsPage from "../../modules/silver/pages/SilverCoinsPage";
import KarigarManagement from "../../modules/karigar/pages/KarigarManagement";
import GoldStockPage from "../../modules/stock/pages/GoldStockPage";
import DiamondStockPage from "../../modules/stock/pages/DiamondStockPage";
import SilverStockPage from "../../modules/stock/pages/SilverStockPage";
import StockImportPage from "../../modules/stock/pages/StockImportPage";
import DeletionAudit from "../../modules/audit/pages/DeletionAudit";
import ImportHistory from "../../modules/audit/pages/ImportHistory";
import RestoreItems from "../../modules/audit/pages/RestoreItems";
import Dashboard from "../../modules/dashboard/pages/Dashboard";
import { KarigarReportsPage, MaterialReportPage, StockTallyPage, TransactionReportsPage } from "../../modules/reports/pages/Reports";
import GoldStockReport from "../../modules/reports/pages/GoldStockReport";
import MeltingReport from "../../modules/reports/pages/MeltingReport";
import DiamondStockReport from "../../modules/reports/pages/DiamondStockReport";
import JewelleryStockReport from "../../modules/reports/pages/JewelleryStockReport";
import SalesManagement from "../../modules/sales/pages/SalesManagement";
import PurchaseManagement from "../../modules/purchase/pages/PurchaseManagement";
import DiamondQualityTracking from "../../modules/diamond/pages/DiamondQualityTracking";
import DiamondOrders from "../../modules/diamond/pages/DiamondOrders";
import DiamondPurchase from "../../modules/diamond/pages/DiamondPurchase";
import DiamondReassortment from "../../modules/diamond/pages/DiamondReassortment";
import JewelleryOrders from "../../modules/jewellery/pages/JewelleryOrders";
import ComingSoon from "../../pages/ComingSoon";
import Accounts from "../../modules/accounts/pages/Accounts";

import ProfilePage from "../../modules/profile/pages/ProfilePage";
import BranchesPage from "../../modules/settings/pages/BranchesPage";
import ClientsPage from "../../modules/settings/pages/ClientsPage";
import VendorsPage from "../../modules/settings/pages/VendorsPage";
import KarigarPage from "../../modules/settings/pages/KarigarPage";
import GeneralPage from "../../modules/settings/pages/GeneralPage";
import TeamPage from "../../modules/settings/pages/TeamPage";
import AccountsSettingsPage from "../../modules/settings/pages/AccountsSettingsPage";

export default function AppRouter() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Switch>
        <Route path="/">
          <Redirect to="/dashboard" />
        </Route>

        <Route path="/dashboard">
          <MainLayout>
            <Dashboard />
          </MainLayout>
        </Route>

        <Route path="/transactions">
          <MainLayout>
            <Transactions />
          </MainLayout>
        </Route>

        <Route path="/gold">
          <Redirect to="/gold/pure" />
        </Route>

        <Route path="/gold/pure">
          <MainLayout>
            <PureGoldPage />
          </MainLayout>
        </Route>

        <Route path="/gold/old">
          <MainLayout>
            <OldGoldPage />
          </MainLayout>
        </Route>

        <Route path="/gold/coins">
          <MainLayout>
            <GoldCoinsPage />
          </MainLayout>
        </Route>

        <Route path="/silver">
          <Redirect to="/silver/pure" />
        </Route>

        <Route path="/silver/pure">
          <MainLayout><PureSilverPage /></MainLayout>
        </Route>

        <Route path="/silver/old">
          <MainLayout><OldSilverPage /></MainLayout>
        </Route>

        <Route path="/silver/coins">
          <MainLayout><SilverCoinsPage /></MainLayout>
        </Route>

        <Route path="/diamond">
          <Redirect to="/diamond/quality" />
        </Route>

        <Route path="/diamond/quality">
          <MainLayout>
            <DiamondQualityTracking />
          </MainLayout>
        </Route>

        <Route path="/diamond/orders">
          <Redirect to="/diamond/sell" />
        </Route>

        <Route path="/diamond/sell">
          <MainLayout>
            <DiamondOrders />
          </MainLayout>
        </Route>

        <Route path="/jewellery">
          <Redirect to="/jewellery/gold" />
        </Route>

        <Route path="/jewellery/gold">
          <MainLayout><JewelleryOrders key="gold" metal="gold" /></MainLayout>
        </Route>

        <Route path="/jewellery/diamond">
          <MainLayout><JewelleryOrders key="diamond" metal="diamond" /></MainLayout>
        </Route>

        <Route path="/jewellery/silver">
          <MainLayout><JewelleryOrders key="silver" metal="silver" /></MainLayout>
        </Route>

        <Route path="/diamond/purchase">
          <MainLayout>
            <DiamondPurchase />
          </MainLayout>
        </Route>

        <Route path="/stock">
          <Redirect to="/stock/gold" />
        </Route>

        <Route path="/stock/gold">
          <MainLayout>
            <GoldStockPage />
          </MainLayout>
        </Route>

        <Route path="/stock/diamond">
          <MainLayout>
            <DiamondStockPage />
          </MainLayout>
        </Route>

        <Route path="/stock/silver">
          <MainLayout>
            <SilverStockPage />
          </MainLayout>
        </Route>

        <Route path="/stock/import">
          <MainLayout>
            <StockImportPage />
          </MainLayout>
        </Route>

        <Route path="/audit">
          <Redirect to="/audit/deletions" />
        </Route>

        <Route path="/audit/deletions">
          <MainLayout>
            <DeletionAudit />
          </MainLayout>
        </Route>

        <Route path="/audit/imports">
          <MainLayout>
            <ImportHistory />
          </MainLayout>
        </Route>

        <Route path="/audit/restore">
          <MainLayout>
            <RestoreItems />
          </MainLayout>
        </Route>

        <Route path="/purchase">
          <MainLayout>
            <PurchaseManagement />
          </MainLayout>
        </Route>

        <Route path="/sales">
          <MainLayout>
            <SalesManagement />
          </MainLayout>
        </Route>

        <Route path="/karigar">
          <Redirect to="/karigar/work-orders" />
        </Route>

        <Route path="/karigar/work-orders">
          <MainLayout><KarigarManagement key="work-orders" tab="work-orders" /></MainLayout>
        </Route>

        <Route path="/karigar/ledger">
          <MainLayout><KarigarManagement key="ledger" tab="ledger" /></MainLayout>
        </Route>

        <Route path="/karigar/diamond-returns">
          <Redirect to="/diamond/reassortment" />
        </Route>

        <Route path="/diamond/reassortment">
          <MainLayout><DiamondReassortment /></MainLayout>
        </Route>

        <Route path="/karigar/bulk">
          <MainLayout><KarigarManagement key="bulk" tab="bulk" /></MainLayout>
        </Route>

        <Route path="/reports">
          <Redirect to="/reports/gold-stock" />
        </Route>

        <Route path="/reports/silver-stock">
          <MainLayout><SilverStockReport /></MainLayout>
        </Route>

        <Route path="/reports/gold-stock">
          <MainLayout>
            <GoldStockReport />
          </MainLayout>
        </Route>

        <Route path="/reports/melting">
          <MainLayout>
            <MeltingReport />
          </MainLayout>
        </Route>

        <Route path="/reports/diamond-stock">
          <MainLayout>
            <DiamondStockReport />
          </MainLayout>
        </Route>

        <Route path="/reports/jewellery-stock">
          <MainLayout>
            <JewelleryStockReport />
          </MainLayout>
        </Route>

        <Route path="/reports/stock-tally">
          <MainLayout>
            <StockTallyPage />
          </MainLayout>
        </Route>

        <Route path="/reports/karigar">
          <MainLayout>
            <KarigarReportsPage />
          </MainLayout>
        </Route>

        <Route path="/reports/material">
          <MainLayout>
            <MaterialReportPage />
          </MainLayout>
        </Route>

        <Route path="/reports/transactions">
          <MainLayout>
            <TransactionReportsPage />
          </MainLayout>
        </Route>

        <Route path="/accounts">
          <Redirect to="/accounts/ledger" />
        </Route>

        <Route path="/accounts/ledger">
          <MainLayout><Accounts key="ledger" tab="ledger" /></MainLayout>
        </Route>

        <Route path="/accounts/account">
          <MainLayout><Accounts key="accounts" tab="accounts" /></MainLayout>
        </Route>

        {/* Settings sub-routes */}
        <Route path="/profile">
          <MainLayout>
            <ProfilePage />
          </MainLayout>
        </Route>

        <Route path="/settings">
          <Redirect to="/settings/branches" />
        </Route>

        <Route path="/settings/branches">
          <MainLayout>
            <BranchesPage />
          </MainLayout>
        </Route>

        <Route path="/settings/clients">
          <MainLayout>
            <ClientsPage />
          </MainLayout>
        </Route>

        <Route path="/settings/vendors">
          <MainLayout>
            <VendorsPage />
          </MainLayout>
        </Route>

        <Route path="/settings/karigar">
          <MainLayout>
            <KarigarPage />
          </MainLayout>
        </Route>

        <Route path="/settings/general">
          <MainLayout>
            <GeneralPage />
          </MainLayout>
        </Route>

        <Route path="/settings/team">
          <MainLayout>
            <TeamPage />
          </MainLayout>
        </Route>

        <Route path="/settings/accounts">
          <MainLayout>
            <AccountsSettingsPage />
          </MainLayout>
        </Route>

        <Route>
          <MainLayout>
            <ComingSoon title="Page Not Found" />
          </MainLayout>
        </Route>
      </Switch>
    </WouterRouter>
  );
}
