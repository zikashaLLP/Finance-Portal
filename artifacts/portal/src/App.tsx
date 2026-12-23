import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AppRouter from "./app/router/AppRouter";
import { Toaster } from "./components/ui/sonner";
import { GoldStoreProvider } from "./modules/gold/store/GoldStore";
import { GoldBookProvider } from "./modules/gold/book/GoldBook";
import { SilverBookProvider } from "./modules/silver/book/SilverBook";
import { StockProvider } from "./modules/stock/book/StockStore";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Gold data is app-wide: the live rate sits in the header on every page */}
      <GoldStoreProvider>
        <GoldBookProvider>
        <SilverBookProvider>
          <StockProvider>
            <AppRouter />
          </StockProvider>
        </SilverBookProvider>
        </GoldBookProvider>
      </GoldStoreProvider>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}

export default App;
