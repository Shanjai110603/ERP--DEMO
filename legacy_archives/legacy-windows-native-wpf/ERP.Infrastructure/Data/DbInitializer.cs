using System;
using System.Linq;
using System.Threading.Tasks;
using ERP.Domain.Entities;
using ERP.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Data;

public static class DbInitializer
{
    public static void Initialize(ErpDbContext context)
    {
        context.Database.EnsureCreated();

        // Enable SQLite WAL mode
        try
        {
            context.Database.ExecuteSqlRaw("PRAGMA journal_mode=WAL;");
            context.Database.ExecuteSqlRaw("PRAGMA synchronous=NORMAL;");
            context.Database.ExecuteSqlRaw("PRAGMA temp_store=MEMORY;");
        }
        catch { }

        // Seed SuperAdmin User if not exists
        if (!context.Users.Any())
        {
            var admin = new AppUser
            {
                Username = "admin",
                DisplayName = "System Administrator",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
                Role = UserRole.SuperAdmin,
                IsActive = true
            };
            context.Users.Add(admin);
        }

        // Seed CompanySettings if not exists
        if (!context.CompanySettings.Any())
        {
            var settings = new CompanySettings
            {
                CompanyName = "ERP Demo Model",
                Tagline = "Quality Scaffolding & Formwork Solutions",
                Address = "SF No. 142/1A, Edikarai Main Road",
                City = "Coimbatore",
                State = "Tamil Nadu",
                StateCode = "33",
                Gstin = "33AABCU9603R1ZM",
                Pan = "AABCU9603R",
                Phone = "+91 98422 12345",
                Email = "contact@erpdemomodel.com",
                BankName = "State Bank of India",
                AccountNo = "38112963918",
                Ifsc = "SBIN0003914",
                UpiId = "erpdemo@sbi",
                DcPrefix = "DC-",
                InvoicePrefix = "INV-",
                GraceHours = 2,
                TermsAndConditions = "1. Goods once delivered are subject to rental charges until safely returned.\n2. Damage or shortage will be assessed upon inward delivery and charged as per standard rates.\n3. Payment is due within 15 days from the invoice date.",
                ThermalPrinterName = "Generic / Text Only",
                EnableGst = true,
                EnableIgst = true,
                EnableTransportFee = true,
                EnableHamaliFee = true,
                EnableDamageFee = true,
                EnableShortageFee = true,
                EnableCautionDeposit = true,
                EnableRoundOff = true,
                EnableRepairModule = true,
                EnableHsnCode = true,
                EnableQrCodeOnPrint = true,
                EnableGatePassOnInvoice = true
            };
            context.CompanySettings.Add(settings);
        }

        // Seed TaxGroups if not exists
        if (!context.TaxGroups.Any())
        {
            context.TaxGroups.AddRange(
                new TaxGroup { Name = "Standard GST (18%)", HsnSacCode = "997312", DefaultGstRate = 18m },
                new TaxGroup { Name = "Concessional GST (12%)", HsnSacCode = "997312", DefaultGstRate = 12m },
                new TaxGroup { Name = "Basic GST (5%)", HsnSacCode = "997312", DefaultGstRate = 5m },
                new TaxGroup { Name = "Tax Exempt (0%)", HsnSacCode = "997312", DefaultGstRate = 0m }
            );
        }

        // Seed Standard Chart of Accounts
        if (!context.Accounts.Any())
        {
            context.Accounts.AddRange(
                new Account { Code = "1010", Name = "Cash in Hand", Type = AccountType.ASSET, Description = "Physical cash at yard" },
                new Account { Code = "1020", Name = "Bank Account (SBI)", Type = AccountType.ASSET, Description = "Primary operating bank account" },
                new Account { Code = "1030", Name = "Sundry Debtors (Accounts Receivable)", Type = AccountType.ASSET, Description = "Receivables from contractors" },
                new Account { Code = "1040", Name = "Equipment Inventory Asset", Type = AccountType.ASSET, Description = "Capitalized scaffolding equipment fleet" },
                new Account { Code = "2010", Name = "Sundry Creditors (Accounts Payable)", Type = AccountType.LIABILITY, Description = "Payables to vendors" },
                new Account { Code = "2020", Name = "Caution Deposits Payable", Type = AccountType.LIABILITY, Description = "Security deposits refundable to contractors" },
                new Account { Code = "2031", Name = "CGST Output Payable", Type = AccountType.LIABILITY, Description = "Central GST output collected" },
                new Account { Code = "2032", Name = "SGST Output Payable", Type = AccountType.LIABILITY, Description = "State GST output collected" },
                new Account { Code = "2033", Name = "IGST Output Payable", Type = AccountType.LIABILITY, Description = "Integrated GST output collected" },
                new Account { Code = "3010", Name = "Owner's Capital", Type = AccountType.EQUITY, Description = "Owner equity" },
                new Account { Code = "4010", Name = "Rental Revenue", Type = AccountType.INCOME, Description = "Income earned from scaffolding equipment hire" },
                new Account { Code = "4020", Name = "Transport & Logistics Income", Type = AccountType.INCOME, Description = "Freight charges billed to customers" },
                new Account { Code = "4030", Name = "Damage & Shortage Recovery Income", Type = AccountType.INCOME, Description = "Recovery fees for repair or loss" },
                new Account { Code = "5010", Name = "Yard Maintenance & Repair Expense", Type = AccountType.EXPENSE, Description = "Workshop expenses for reconditioning" },
                new Account { Code = "5020", Name = "Hamali & Loading Expense", Type = AccountType.EXPENSE, Description = "Labor costs for loading/unloading" }
            );
        }

        context.SaveChanges();
    }
}
