import type { SaleType } from "../components/SaleModal";

export type Sale = {
  id: string;
  billNo: string;
  date: string;
  customer: string;
  type?: SaleType;
  item?: string;
  totalAmount: number;
  payment: number;
};

export const mockSales: Sale[] = [
  { id:"s1",  billNo:"D01/07/18",       date:"2026-07-12", customer:"HETAL DI",                          type:"Gold Jewellery", item:"Gold Earrings 22K — 2.4g", totalAmount:18540,     payment:18540 },
  { id:"s2",  billNo:"D01/07/23",       date:"2026-07-12", customer:"Mahak Mam",                         type:"Diamond Jewellery", item:"Diamond Pendant 18K", totalAmount:44863.71,  payment:20000 },
  { id:"s3",  billNo:"D01/07/21",       date:"2026-07-11", customer:"JIGNESH BHAI C/O DARSHANA DIDI",    type:"Diamond Jewellery", item:"Diamond Necklace Set 18K", totalAmount:141364.41, payment:141364.41 },
  { id:"s4",  billNo:"D01/07/20",       date:"2026-07-11", customer:"SUSHMA GUPTA BNI",                  type:"Gold Jewellery", item:"Gold Pendant 22K — 2.18g", totalAmount:24780.77,  payment:0 },
  { id:"s5",  billNo:"SJ099/2026-27",   date:"2026-07-11", customer:"JIGNESH BHAI C/O DARSHANA DIDI",    type:"Loose Diamonds", item:"CVD Solitaire 0.50ct", totalAmount:24682.92,  payment:24682.92 },
  { id:"s6",  billNo:"D01/07/19",       date:"2026-07-10", customer:"VARSHA TESSI",                      type:"Gold Jewellery", item:"Mangalsutra Chain 22K", totalAmount:52100.00,  payment:25000 },
  { id:"s7",  billNo:"D01/07/17",       date:"2026-07-10", customer:"RAMESH SHAH",                       type:"Repairing Bill", item:"Bangle repair & polish", totalAmount:33200.00,  payment:33200 },
  { id:"s8",  billNo:"D01/07/16",       date:"2026-07-09",  customer:"PRIYA MEHTA",                       type:"Diamond Jewellery", item:"Diamond Ring 18K", totalAmount:87500.00,  payment:87500 },
  { id:"s9",  billNo:"D01/07/15",       date:"2026-07-09",  customer:"ANKIT C/F BHAVESH BHAI",            type:"Gold Jewellery", item:"Gold Bangles 22K (pair)", totalAmount:210000.00, payment:150000 },
  { id:"s10", billNo:"D01/07/14",       date:"2026-07-08",  customer:"DEEPA MAM",                         type:"Repairing Bill", item:"Chain resizing", totalAmount:16400.00,  payment:0 },
  { id:"s11", billNo:"SJ097/2026-27",   date:"2026-07-08",  customer:"BISMI (BHAVESH)",                   type:"Loose Diamonds", item:"Shade diamonds 1.2ct", totalAmount:44250.00,  payment:44250 },
  { id:"s12", billNo:"D01/07/13",       date:"2026-07-07",  customer:"HEENA KHATRI",                      type:"Gold Jewellery", item:"Gold Chain 18K — 4.54g", totalAmount:28900.00,  payment:10000 },
];
