import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Gem,
  Hammer,
  Package,
  ShoppingCart,
  ShoppingBag,
  Diamond,
  Medal,
  Hexagon,
  ChevronRight,
  ChevronDown,
  LogOut,
  Settings,
  BarChart2,
  LayoutDashboard,
  Wallet,
  Building2,
  Users,
  Truck,
  Tag,
  UserCog,
  Landmark,
  Flame,
  Coins,
  ClipboardList,
  FileSpreadsheet,
  ShieldAlert,
  History,
  RotateCcw,
  Layers,
  ArrowLeftRight,
  Crown, BookOpen, Shuffle } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type NavItem = { name: string; icon: React.ElementType; path: string };

const GOLD_SUB_ITEMS: NavItem[] = [
  { name: "Pure Gold",  icon: Gem,   path: "/gold/pure"  },
  { name: "Old Gold",   icon: Flame, path: "/gold/old"   },
  { name: "Gold Coins", icon: Coins, path: "/gold/coins" },
];

const SILVER_SUB_ITEMS: NavItem[] = [
  { name: "Pure Silver",  icon: Medal, path: "/silver/pure"  },
  { name: "Old Silver",   icon: Flame, path: "/silver/old"   },
  { name: "Silver Coins", icon: Coins, path: "/silver/coins" },
];

const ACCOUNTS_SUB_ITEMS: NavItem[] = [
  { name: "Ledger",  icon: BookOpen, path: "/accounts/ledger"  },
  { name: "Account", icon: Landmark, path: "/accounts/account" },
];

const JEWELLERY_SUB_ITEMS: NavItem[] = [
  { name: "Gold",    icon: Gem,     path: "/jewellery/gold"    },
  { name: "Diamond", icon: Diamond, path: "/jewellery/diamond" },
  { name: "Silver",  icon: Medal,   path: "/jewellery/silver"  },
];

const KARIGAR_SUB_ITEMS: NavItem[] = [
  { name: "Work Orders",      icon: ClipboardList, path: "/karigar/work-orders"     },
  { name: "Karigar Ledger",   icon: BookOpen,      path: "/karigar/ledger"          },
  { name: "Bulk Management",  icon: Layers,        path: "/karigar/bulk"            },
];

const STOCK_SUB_ITEMS: NavItem[] = [
  { name: "Gold",    icon: Gem,     path: "/stock/gold"    },
  { name: "Diamond", icon: Diamond, path: "/stock/diamond" },
  { name: "Silver",  icon: Medal,   path: "/stock/silver"  },
  { name: "Import",  icon: FileSpreadsheet, path: "/stock/import" },
];

const REPORT_SUB_ITEMS = [
  { name: "Gold Stock",      icon: Gem,           path: "/reports/gold-stock" },
  { name: "Silver Stock",    icon: Medal,         path: "/reports/silver-stock" },
  { name: "Melting",         icon: Flame,         path: "/reports/melting" },
  { name: "Diamond Stock",   icon: Diamond,       path: "/reports/diamond-stock" },
  { name: "Jewellery Stock", icon: Package,       path: "/reports/jewellery-stock" },
  { name: "Stock Tally",     icon: ClipboardList, path: "/reports/stock-tally" },
  { name: "Karigar",         icon: Hammer,        path: "/reports/karigar" },
  { name: "Material",        icon: Layers,        path: "/reports/material" },
  { name: "Transactions",    icon: ArrowLeftRight, path: "/reports/transactions" },
];

const DIAMOND_SUB_ITEMS = [
  { name: "Quality Tracking", icon: Gem,     path: "/diamond/quality" },
  { name: "Sell",             icon: ShoppingCart,  path: "/diamond/sell" },
  { name: "Purchase",         icon: ShoppingBag,   path: "/diamond/purchase" },
  { name: "Reassortment",     icon: Shuffle,       path: "/diamond/reassortment" },
];

const AUDIT_SUB_ITEMS: NavItem[] = [
  { name: "Deletion Audit", icon: ShieldAlert, path: "/audit/deletions" },
  { name: "Import History", icon: History,     path: "/audit/imports"   },
  { name: "Restore Items",  icon: RotateCcw,   path: "/audit/restore"   },
];

const SETTINGS_SUB_ITEMS: NavItem[] = [
  { name: "Branch Management",   icon: Building2, path: "/settings/branches" },
  { name: "Team Management",    icon: UserCog,   path: "/settings/team"     },
  { name: "Karigar Management", icon: Hammer,    path: "/settings/karigar"  },
  { name: "Jewellery Settings",  icon: Tag,       path: "/settings/general"  },
  { name: "Account Settings",   icon: Landmark,  path: "/settings/accounts" },
];

const NAV_ITEMS: NavItem[] = [
  { name: "Jewellery Purchase",  icon: ShoppingBag,     path: "/purchase"  },
  { name: "Jewellery Sales",     icon: ShoppingCart,    path: "/sales"     },
  { name: "Client Management",   icon: Users,           path: "/settings/clients"  },
  { name: "Vendor Management",   icon: Truck,           path: "/settings/vendors"  },
];

const testId = (name: string) => `nav-${name.toLowerCase().replace(/\s+/g, "-")}`;

interface RowProps { location: string; isExpanded: boolean; labelCls: string }

function NavLink({ item, location, isExpanded, labelCls }: RowProps & { item: NavItem }) {
  const isActive = location.startsWith(item.path);
  const Icon = item.icon;
  return (
    <Link href={item.path} className="block w-full">
      <div
        data-testid={testId(item.name)}
        className={cn(
          "flex items-center px-3 py-2 rounded-lg transition-colors",
          isExpanded ? "justify-start" : "justify-center",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon className={cn("h-4 w-4 shrink-0", isActive && "stroke-[2.5px]")} />
        <span className={labelCls}>{item.name}</span>
        {isExpanded && isActive && (
          <ChevronRight className="h-3 w-3 text-muted-foreground ml-auto shrink-0" />
        )}
      </div>
    </Link>
  );
}

/** Expandable menu entry with sub-pages (Gold Management, Settings). */
function NavGroup({ name, icon: Icon, root, items, location, isExpanded, labelCls }: RowProps & {
  name: string; icon: React.ElementType; root: string; items: NavItem[];
}) {
  const isInside = location.startsWith(root);
  const [open, setOpen] = useState(isInside);
  /* open the group when a link lands on one of its pages */
  useEffect(() => { if (isInside) setOpen(true); }, [isInside]);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        data-testid={testId(name)}
        className={cn(
          "w-full flex items-center pl-3 pr-1 py-2 rounded-lg transition-colors",
          isExpanded ? "justify-start" : "justify-center",
          isInside
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
        )}
      >
        <Icon className={cn("h-4 w-4 shrink-0", isInside && "stroke-[2.5px]")} />
        <span className={cn(labelCls, "min-w-0 text-ellipsis", isExpanded && "tracking-tight")} title={name}>{name}</span>
        {isExpanded && (
          <span className="ml-auto shrink-0">
            {open
              ? <ChevronDown className="h-3 w-3 text-muted-foreground" />
              : <ChevronRight className="h-3 w-3 text-muted-foreground" />}
          </span>
        )}
      </button>
      {open && isExpanded && (
        <div className="mt-0.5 space-y-0.5 pl-3">
          {items.map((sub) => {
            const isSubActive = location === sub.path || location.startsWith(sub.path + "/");
            const SubIcon = sub.icon;
            return (
              <Link key={sub.path} href={sub.path} className="block w-full">
                <div
                  data-testid={testId(sub.name)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors text-[13px]",
                    isSubActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                  )}
                >
                  <SubIcon className={cn("h-3.5 w-3.5 shrink-0", isSubActive && "stroke-[2.5px]")} />
                  <span className="whitespace-nowrap overflow-hidden">{sub.name}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface SidebarProps {
  isPinned: boolean;
  forceCollapsed: boolean;
  onPinnedChange: (pinned: boolean) => void;
}

export default function Sidebar({ isPinned, forceCollapsed, onPinnedChange }: SidebarProps) {
  const [location]  = useLocation();
  const [isHovered, setIsHovered] = useState(false);

  const isExpanded = !forceCollapsed && (isPinned || isHovered);

  const navScrollRef   = useRef<HTMLDivElement>(null);
  const savedScrollRef = useRef(0);

  useLayoutEffect(() => {
    if (navScrollRef.current) {
      navScrollRef.current.scrollTop = savedScrollRef.current;
    }
  }, [location]);

  const labelCls = cn(
    "text-sm whitespace-nowrap overflow-hidden transition-all duration-300",
    isExpanded ? "opacity-100 max-w-[160px] ml-3" : "opacity-0 max-w-0 ml-0",
  );

  const row = { location, isExpanded, labelCls };

  return (
    <aside
      className={cn(
        "absolute inset-y-0 left-0 z-50 flex flex-col",
        "transition-all duration-300 ease-in-out overflow-hidden",
        isExpanded ? "w-[220px] bg-background" : "w-[56px] bg-background",
        isExpanded && !isPinned && "shadow-[4px_0_24px_rgba(0,0,0,0.07)]",
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-3 shrink-0">
        <div className="h-8 w-8 bg-foreground rounded-lg flex items-center justify-center shrink-0">
          <Hexagon className="h-5 w-5 text-background fill-background" />
        </div>
        <div className={cn(
          "flex items-center min-w-0 overflow-hidden transition-all duration-300",
          isExpanded ? "opacity-100 max-w-[160px] ml-2" : "opacity-0 max-w-0 ml-0",
        )}>
          <span className="font-semibold text-[15px] tracking-tight whitespace-nowrap text-foreground">
            Accounting Portal
          </span>
        </div>
      </div>

      {/* Scrollable nav */}
      <div
        ref={navScrollRef}
        className="flex-1 overflow-y-auto sidebar-scrollbar px-2 py-2"
        onScroll={(e) => {
          savedScrollRef.current = (e.target as HTMLDivElement).scrollTop;
        }}
      >
        <nav className="space-y-0.5">
          <NavLink item={{ name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" }} {...row} />
          <NavGroup name="Gold Management" icon={Gem} root="/gold" items={GOLD_SUB_ITEMS} {...row} />
          <NavGroup name="Silver Management" icon={Medal} root="/silver" items={SILVER_SUB_ITEMS} {...row} />
          <NavGroup name="Diamond Management" icon={Diamond} root="/diamond" items={DIAMOND_SUB_ITEMS} {...row} />
          <NavGroup name="Jewellery Management" icon={Crown} root="/jewellery" items={JEWELLERY_SUB_ITEMS} {...row} />
          <NavGroup name="Stock Management" icon={Package} root="/stock" items={STOCK_SUB_ITEMS} {...row} />
          {NAV_ITEMS.slice(0, 2).map((item) => <NavLink key={item.name} item={item} {...row} />)}
          <NavGroup name="Karigar Management" icon={Hammer} root="/karigar" items={KARIGAR_SUB_ITEMS} {...row} />
          <NavGroup name="Reports" icon={BarChart2} root="/reports" items={REPORT_SUB_ITEMS} {...row} />
          <NavGroup name="Audit" icon={ShieldAlert} root="/audit" items={AUDIT_SUB_ITEMS} {...row} />
          <NavGroup name="Accounts" icon={Wallet} root="/accounts" items={ACCOUNTS_SUB_ITEMS} {...row} />
          {NAV_ITEMS.slice(2).map((item) => <NavLink key={item.name} item={item} {...row} />)}
          <NavGroup name="Settings" icon={Settings} root="/settings" items={SETTINGS_SUB_ITEMS} {...row} />
        </nav>
      </div>

      {/* Footer */}
      <div className="pb-2 shrink-0 border-t border-border pt-2 px-2 space-y-0.5">
        {/* User row — navigates to /profile */}
        <Link href="/profile" className="block w-full">
          <div className={cn(
            "flex items-center px-3 py-2 rounded-lg transition-colors cursor-pointer",
            location.startsWith("/profile")
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "hover:bg-sidebar-accent/50",
            isExpanded ? "justify-start" : "justify-center",
          )}>
            <Avatar className="h-7 w-7 bg-blue-100 text-blue-700 shrink-0">
              <AvatarFallback className="bg-transparent text-[10px] font-semibold">AU</AvatarFallback>
            </Avatar>
            <div className={cn(
              "flex flex-col overflow-hidden transition-all duration-300",
              isExpanded ? "opacity-100 max-w-[120px] ml-3" : "opacity-0 max-w-0 ml-0",
            )}>
              <span className="text-sm font-medium text-foreground leading-none mb-1 whitespace-nowrap">Admin User</span>
              <span className="text-[11px] text-muted-foreground leading-none whitespace-nowrap">admin@portal.com</span>
            </div>
            {isExpanded && <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto shrink-0" />}
          </div>
        </Link>

        {/* Logout row */}
        <button
          className={cn(
            "w-full flex items-center px-3 py-2 rounded-lg transition-colors",
            "text-red-500 hover:bg-red-50 hover:text-red-600",
            isExpanded ? "justify-start" : "justify-center",
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className={cn(
            "text-sm whitespace-nowrap overflow-hidden transition-all duration-300",
            isExpanded ? "opacity-100 max-w-[160px] ml-3" : "opacity-0 max-w-0 ml-0",
          )}>
            Logout
          </span>
          {isExpanded && <ChevronRight className="h-4 w-4 ml-auto shrink-0 opacity-60" />}
        </button>
      </div>
    </aside>
  );
}
