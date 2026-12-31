# ERP Demo Model — Legacy Archives Directory
*Archived Date: 19 November 2026*

This directory preserves the legacy implementations of the ERP Demo Model for reference and templating during the complete rebuild:

---

## 1. `legacy-web-app/`
- **Origin**: `c:\Users\shanj\OneDrive\Desktop\ERP`
- **Technology Stack**: Next.js 15, React 19, TypeScript, Tailwind CSS, Prisma ORM, SQLite (`prisma/dev.db`).
- **Features Preserved**:
  - Full 14 Enterprise Modules: Live Yard Stock Dashboard, Challans & Gate Pass (HTML5 touch signature pad), Parties & Sites, Quotations, Rental Billing Engine (batch calculations), Invoices & Credit/Debit Notes, Equipment & Kits, Workshop Repair Bay, Purchases & CapEx, Vouchers & Receipts, Double-Entry Ledgers, GST & Tally Sync, Tamper-Evident Audit Trail, Company Settings & White-Label Profile.
  - New verified features: Blank production stock database (`dev.db` with 0 mock equipment items), 12 dynamic Fees & Taxes toggle switches, and Unified Tax Invoice-cum-Delivery Challan print layouts (A4 & 80mm thermal roll).
  - Business Engines: `accounting-engine.ts`, `rental-engine.ts`, `tax-engine.ts`, `inventory-engine.ts`, `export-engine.ts`.

---

## 2. `legacy-windows-native-wpf/`
- **Origin**: `c:\Users\shanj\OneDrive\Desktop\ERP-Native`
- **Technology Stack**: C# .NET 10, Windows Presentation Foundation (WPF), WPF-UI 4.3.0, CommunityToolkit.Mvvm, Entity Framework Core 10, QuestPDF, ClosedXML, QRCoder, SQLite WAL.
- **Reference Assets**:
  - Clean Architecture Domain entities (21 domain models).
  - EF Core database schema, WAL configuration, and superadmin seeds.
  - Native Windows Spooler raw thermal printing service (`System.Printing`).
  - Pixel-perfect A4 PDF generator via QuestPDF.

---

## 3. `legacy-windows-desktop-shell/`
- **Origin**: `c:\Users\shanj\OneDrive\Desktop\ERP-Desktop`
- **Technology Stack**: C# .NET 10 WPF, Microsoft Edge WebView2, DWM Windows 11 Interop.
- **Reference Assets**:
  - Windows 11 DWM rounded corners & Mica backdrop APIs (`DwmSetWindowAttribute`).
  - Custom Fluent TitleBar with Windows 11 caption buttons (Minimize, Maximize/Restore, Close).
  - Background process supervisor and local port polling.

---
*These archives serve as the complete specification and template for rebuilding the unified, ultimate Windows 11 desktop application.*
