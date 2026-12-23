import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import MainLayout from "../layouts/MainLayout";
import Transactions from "../../modules/transactions/pages/Transactions";
import PureGoldPage from "../../modules/gold/pages/PureGoldPage";
import OldGoldPage from "../../modules/gold/pages/OldGoldPage";
import GoldCoinsPage from "../../modules/gold/pages/GoldCoinsPage";
import SilverManagement from "../../modules/silver/pages/SilverManagement";
import KarigarManagement from "../../modules/karigar/pages/KarigarManagement";
import GoldStockPage from "../../modules/stock/pages/GoldStockPage";
import DiamondStockPage from "../../modules/stock/pages/DiamondStockPage";
import SilverStockPage from "../../modules/stock/pages/SilverStockPage";
import StockImportPage from "../../modules/stock/pages/StockImportPage";
import DeletionAudit from "../../modules/audit/pages/DeletionAudit";
import ImportHistory from "../../modules/audit/pages/ImportHistory";
import RestoreItems from "../../modules/audit/pages/RestoreItems";
import Dashboard from "../../modules/dashboard/pages/Dashboard";
import Reports from "../../modules/reports/pages/Reports";
import SalesManagement from "../../modules/sales/pages/SalesManagement";
import PurchaseManagement from "../../modules/purchase/pages/PurchaseManagement";
import DiamondQualityTracking from "../../modules/diamond/pages/DiamondQualityTracking";
import DiamondOrders from "../../modules/diamond/pages/DiamondOrders";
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
          <MainLayout>
            <SilverManagement />
          </MainLayout>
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
          <MainLayout>
            <DiamondOrders />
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
          <MainLayout>
            <KarigarManagement />
          </MainLayout>
        </Route>

        <Route path="/reports">
          <MainLayout>
            <Reports />
          </MainLayout>
        </Route>

        <Route path="/accounts">
          <MainLayout>
            <Accounts />
          </MainLayout>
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
