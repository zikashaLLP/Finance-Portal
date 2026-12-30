import { useLocation } from "wouter";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import NotificationBell from "./NotificationBell";
import { HeaderGoldRates } from "@/modules/gold/components/HeaderGoldRates";

const ROUTE_META: { match: (p: string) => boolean; title: string; subtitle: string }[] = [
  { match: (p) => p.startsWith("/dashboard"),         title: "Dashboard",          subtitle: "Overview"                        },
  { match: (p) => p.startsWith("/gold/pure"),         title: "Pure Gold",          subtitle: "Purchase, sell & issue pure gold" },
  { match: (p) => p.startsWith("/gold/old"),          title: "Old Gold",           subtitle: "Purchase, melt, sell & issue old gold" },
  { match: (p) => p.startsWith("/gold/coins"),        title: "Gold Coins",         subtitle: "Purchase, sell & issue coins"    },
  { match: (p) => p.startsWith("/gold"),              title: "Gold Management",    subtitle: "Gold inventory & purity"         },
  { match: (p) => p.startsWith("/silver/pure"),       title: "Pure Silver",        subtitle: "Purchase, sell & issue pure silver" },
  { match: (p) => p.startsWith("/silver/old"),        title: "Old Silver",         subtitle: "Purchase, melt, sell & issue old silver" },
  { match: (p) => p.startsWith("/silver/coins"),      title: "Silver Coins",       subtitle: "Purchase, sell & issue coins"    },
  { match: (p) => p.startsWith("/silver"),            title: "Silver Management",  subtitle: "Silver inventory & purity"       },
  { match: (p) => p.startsWith("/jewellery/gold"),    title: "Gold Jewellery Orders",    subtitle: "Jewellery Management"   },
  { match: (p) => p.startsWith("/jewellery/diamond"), title: "Diamond Jewellery Orders", subtitle: "Jewellery Management"   },
  { match: (p) => p.startsWith("/jewellery/silver"),  title: "Silver Jewellery Orders",  subtitle: "Jewellery Management"   },
  { match: (p) => p.startsWith("/diamond/sell"),      title: "Diamond Sell",       subtitle: "Diamond sales to clients"        },
  { match: (p) => p.startsWith("/diamond/purchase"),  title: "Diamond Purchase",   subtitle: "Diamonds bought from vendors"    },
  { match: (p) => p.startsWith("/diamond/reassortment"), title: "Reassortment", subtitle: "Diamond returns from karigars, sorted into qualities" },
  { match: (p) => p.startsWith("/diamond"),           title: "Diamond Quality Tracking", subtitle: "Stock of each diamond quality" },
  { match: (p) => p.startsWith("/stock/gold"),       title: "Gold Stock",         subtitle: "Gold jewellery pieces"           },
  { match: (p) => p.startsWith("/stock/diamond"),    title: "Diamond Stock",      subtitle: "Diamond jewellery pieces"        },
  { match: (p) => p.startsWith("/stock/import"),     title: "Stock Import",       subtitle: "Add pieces from an Excel file"   },
  { match: (p) => p.startsWith("/stock/silver"),     title: "Silver Stock",       subtitle: "Silver jewellery pieces"         },
  { match: (p) => p.startsWith("/audit/deletions"),  title: "Deletion Audit",     subtitle: "Deleted entries and reasons"     },
  { match: (p) => p.startsWith("/audit/imports"),    title: "Import History",     subtitle: "Imported stock files"            },
  { match: (p) => p.startsWith("/audit/restore"),    title: "Restore Items",      subtitle: "Bring back deleted pieces"       },
  { match: (p) => p.startsWith("/stock"),             title: "Stock Management",   subtitle: "Inventory & stock levels"        },
  { match: (p) => p.startsWith("/purchase"),          title: "Jewellery Purchase", subtitle: "Purchase orders & suppliers"     },
  { match: (p) => p.startsWith("/sales"),             title: "Jewellery Sales",    subtitle: "Sales orders & clients"          },
  { match: (p) => p.startsWith("/karigar/work-orders"), title: "Work Orders",     subtitle: "Karigar Management"   },
  { match: (p) => p.startsWith("/karigar/ledger"),      title: "Karigar Ledger",  subtitle: "Karigar Management"   },
  { match: (p) => p.startsWith("/karigar/bulk"),        title: "Bulk Management", subtitle: "Karigar Management"   },
  { match: (p) => p.startsWith("/karigar"),           title: "Karigar",            subtitle: "Karigar work & assignments"      },
  { match: (p) => p.startsWith("/reports/silver-stock"), title: "Silver Stock Report", subtitle: "Opening, closing and silver entries" },
  { match: (p) => p.startsWith("/reports/gold-stock"), title: "Gold Stock Report", subtitle: "Opening, closing and gold entries" },
  { match: (p) => p.startsWith("/reports/melting"), title: "Melting Report", subtitle: "Lots sent, received and melting loss" },
  { match: (p) => p.startsWith("/reports/diamond-stock"), title: "Diamond Stock Report", subtitle: "Loose diamonds per quality" },
  { match: (p) => p.startsWith("/reports/jewellery-stock"), title: "Jewellery Stock Report", subtitle: "Pieces by metal and category" },
  { match: (p) => p.startsWith("/reports/stock-tally"), title: "Stock Tally", subtitle: "Daily stock check" },
  { match: (p) => p.startsWith("/reports/karigar"), title: "Karigar Report", subtitle: "Karigar work and balances" },
  { match: (p) => p.startsWith("/reports/material"), title: "Material Report", subtitle: "Material given and received" },
  { match: (p) => p.startsWith("/reports/transactions"), title: "Transaction Reports", subtitle: "Income and expense reports" },
  { match: (p) => p.startsWith("/reports"),           title: "Reports",            subtitle: "Business analytics & reports"    },
  { match: (p) => p.startsWith("/accounts/ledger"),   title: "Ledger",             subtitle: "Accounts"                        },
  { match: (p) => p.startsWith("/accounts/account"),  title: "Account",            subtitle: "Cash & bank accounts"            },
  { match: (p) => p.startsWith("/accounts"),          title: "Accounts",           subtitle: "Accounting & ledger"             },
  { match: (p) => p.startsWith("/transactions"),      title: "Transactions",       subtitle: "Payment records"                 },
  { match: (p) => p.startsWith("/profile"),           title: "My Profile",         subtitle: "Account details & settings"      },
  { match: (p) => p.startsWith("/settings/clients"),  title: "Client Management",  subtitle: "Manage client accounts"          },
  { match: (p) => p.startsWith("/settings/vendors"),  title: "Vendor Management",  subtitle: "Manage vendor accounts"          },
  { match: (p) => p.startsWith("/settings/branches"), title: "Branch Management",  subtitle: "Manage store branches"           },
  { match: (p) => p.startsWith("/settings/karigar"),  title: "Karigar Management", subtitle: "Karigar types & rates"           },
  { match: (p) => p.startsWith("/settings/general"),  title: "Jewellery Settings",  subtitle: "App preferences & configuration" },
  { match: (p) => p.startsWith("/settings/team"),     title: "Team Management",    subtitle: "Roles, users & permissions"      },
  { match: (p) => p.startsWith("/settings/accounts"), title: "Account Settings",   subtitle: "Cash & bank accounts"            },
  { match: (p) => p.startsWith("/settings"),          title: "Settings",           subtitle: "App configuration"               },
  { match: (p) => p.startsWith("/finance"),           title: "Finance Planning",   subtitle: "Financial overview"              },
  { match: (p) => p.startsWith("/ledger"),            title: "Ledger",             subtitle: "Balance & entries"               },
  { match: (p) => p.startsWith("/approvals"),         title: "Approvals",          subtitle: "Pending approvals"               },
  { match: (p) => p.startsWith("/ground-staff"),      title: "Ground Staff",       subtitle: "Staff tracking"                  },
];

function getPageMeta(location: string) {
  const match = ROUTE_META.find((r) => r.match(location));
  return match ?? { title: "Portal", subtitle: "Jewellery Management System" };
}

interface TopbarProps {
  isExpanded: boolean;
  onToggle: () => void;
}

export default function Topbar({ isExpanded, onToggle }: TopbarProps) {
  const [location] = useLocation();
  const { title, subtitle } = getPageMeta(location);

  return (
    <header
      className="h-16 bg-transparent border-b border-border flex items-center justify-between px-6 shrink-0"
      data-testid="topbar"
    >
      <div className="flex items-center gap-4">
        {/* Sidebar toggle */}
        <button
          onClick={onToggle}
          title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
        >
          {isExpanded
            ? <PanelLeftClose className="h-4 w-4" />
            : <PanelLeftOpen  className="h-4 w-4" />
          }
        </button>

        {/* Page title */}
        <div>
          <h1 className="text-xl font-semibold text-foreground tracking-tight leading-tight">{title}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <HeaderGoldRates />
        <NotificationBell />
      </div>
    </header>
  );
}
