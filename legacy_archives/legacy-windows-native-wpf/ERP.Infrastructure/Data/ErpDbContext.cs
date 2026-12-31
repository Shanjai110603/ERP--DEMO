using System;
using System.IO;
using ERP.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Data;

public class ErpDbContext : DbContext
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<CompanySettings> CompanySettings => Set<CompanySettings>();
    public DbSet<TaxGroup> TaxGroups => Set<TaxGroup>();
    public DbSet<EquipmentItem> EquipmentItems => Set<EquipmentItem>();
    public DbSet<EquipmentKit> EquipmentKits => Set<EquipmentKit>();
    public DbSet<EquipmentKitLine> EquipmentKitLines => Set<EquipmentKitLine>();
    public DbSet<StockLedger> StockLedger => Set<StockLedger>();
    public DbSet<Party> Parties => Set<Party>();
    public DbSet<PartySite> PartySites => Set<PartySite>();
    public DbSet<Quotation> Quotations => Set<Quotation>();
    public DbSet<QuotationLine> QuotationLines => Set<QuotationLine>();
    public DbSet<UnifiedInvoice> Invoices => Set<UnifiedInvoice>();
    public DbSet<UnifiedInvoiceLine> InvoiceLines => Set<UnifiedInvoiceLine>();
    public DbSet<RentalBatch> RentalBatches => Set<RentalBatch>();
    public DbSet<CreditDebitNote> CreditDebitNotes => Set<CreditDebitNote>();
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<JournalEntry> JournalEntries => Set<JournalEntry>();
    public DbSet<JournalLine> JournalLines => Set<JournalLine>();
    public DbSet<Voucher> Vouchers => Set<Voucher>();
    public DbSet<VendorPurchase> VendorPurchases => Set<VendorPurchase>();
    public DbSet<RepairLog> RepairLogs => Set<RepairLog>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public ErpDbContext() { }

    public ErpDbContext(DbContextOptions<ErpDbContext> options) : base(options) { }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        if (!optionsBuilder.IsConfigured)
        {
            var appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            var erpDir = Path.Combine(appData, "ERPDemoModel");
            Directory.CreateDirectory(erpDir);
            var dbPath = Path.Combine(erpDir, "erp_native.db");

            optionsBuilder.UseSqlite($"Data Source={dbPath}");
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // AppUser
        modelBuilder.Entity<AppUser>(e =>
        {
            e.HasIndex(u => u.Username).IsUnique();
        });

        // EquipmentItem
        modelBuilder.Entity<EquipmentItem>(e =>
        {
            e.HasIndex(i => i.Sku).IsUnique();
            e.Property(i => i.DailyRate).HasPrecision(18, 2);
            e.Property(i => i.WeeklyRate).HasPrecision(18, 2);
            e.Property(i => i.MonthlyRate).HasPrecision(18, 2);
            e.Property(i => i.ReplacementCost).HasPrecision(18, 2);
            e.Property(i => i.DefaultRepairFee).HasPrecision(18, 2);
            e.Property(i => i.CustomGstRate).HasPrecision(5, 2);

            e.HasOne(i => i.TaxGroup)
                .WithMany(tg => tg.Items)
                .HasForeignKey(i => i.TaxGroupId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // EquipmentKitLine
        modelBuilder.Entity<EquipmentKitLine>(e =>
        {
            e.HasOne(kl => kl.Kit)
                .WithMany(k => k.Lines)
                .HasForeignKey(kl => kl.KitId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(kl => kl.Item)
                .WithMany(i => i.KitLines)
                .HasForeignKey(kl => kl.ItemId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PartySite
        modelBuilder.Entity<PartySite>(e =>
        {
            e.HasOne(s => s.Party)
                .WithMany(p => p.Sites)
                .HasForeignKey(s => s.PartyId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Quotation
        modelBuilder.Entity<Quotation>(e =>
        {
            e.HasIndex(q => q.QuoteNumber).IsUnique();
            e.Property(q => q.TransportFee).HasPrecision(18, 2);
            e.Property(q => q.CautionDeposit).HasPrecision(18, 2);

            e.HasOne(q => q.Party)
                .WithMany(p => p.Quotations)
                .HasForeignKey(q => q.PartyId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // QuotationLine
        modelBuilder.Entity<QuotationLine>(e =>
        {
            e.Property(ql => ql.AgreedDailyRate).HasPrecision(18, 2);
            e.Property(ql => ql.AgreedMonthlyRate).HasPrecision(18, 2);

            e.HasOne(ql => ql.Quotation)
                .WithMany(q => q.Lines)
                .HasForeignKey(ql => ql.QuotationId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(ql => ql.Item)
                .WithMany(i => i.QuotationLines)
                .HasForeignKey(ql => ql.ItemId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // UnifiedInvoice
        modelBuilder.Entity<UnifiedInvoice>(e =>
        {
            e.HasIndex(i => i.DocumentNo).IsUnique();
            e.Property(i => i.TransportFee).HasPrecision(18, 2);
            e.Property(i => i.HamaliFee).HasPrecision(18, 2);
            e.Property(i => i.Subtotal).HasPrecision(18, 2);
            e.Property(i => i.TotalCgst).HasPrecision(18, 2);
            e.Property(i => i.TotalSgst).HasPrecision(18, 2);
            e.Property(i => i.TotalIgst).HasPrecision(18, 2);
            e.Property(i => i.RoundOff).HasPrecision(18, 2);
            e.Property(i => i.GrandTotal).HasPrecision(18, 2);
            e.Property(i => i.PaidAmount).HasPrecision(18, 2);

            e.HasOne(i => i.Party)
                .WithMany(p => p.Invoices)
                .HasForeignKey(i => i.PartyId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(i => i.Site)
                .WithMany(s => s.Invoices)
                .HasForeignKey(i => i.SiteId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // UnifiedInvoiceLine
        modelBuilder.Entity<UnifiedInvoiceLine>(e =>
        {
            e.Property(l => l.BilledQty).HasPrecision(18, 2);
            e.Property(l => l.Rate).HasPrecision(18, 2);
            e.Property(l => l.TaxableAmount).HasPrecision(18, 2);
            e.Property(l => l.AppliedGstPct).HasPrecision(5, 2);
            e.Property(l => l.CgstAmount).HasPrecision(18, 2);
            e.Property(l => l.SgstAmount).HasPrecision(18, 2);
            e.Property(l => l.IgstAmount).HasPrecision(18, 2);
            e.Property(l => l.LineTotal).HasPrecision(18, 2);
            e.Property(l => l.AppliedRepairFee).HasPrecision(18, 2);
            e.Property(l => l.AppliedShortageFee).HasPrecision(18, 2);

            e.HasOne(l => l.Invoice)
                .WithMany(i => i.Lines)
                .HasForeignKey(l => l.InvoiceId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(l => l.Item)
                .WithMany(i => i.InvoiceLines)
                .HasForeignKey(l => l.ItemId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Account
        modelBuilder.Entity<Account>(e =>
        {
            e.HasIndex(a => a.Code).IsUnique();
        });

        // JournalEntry & JournalLine
        modelBuilder.Entity<JournalEntry>(e =>
        {
            e.HasIndex(j => j.EntryNumber).IsUnique();
            e.Property(j => j.TotalDebit).HasPrecision(18, 2);
            e.Property(j => j.TotalCredit).HasPrecision(18, 2);
        });

        modelBuilder.Entity<JournalLine>(e =>
        {
            e.Property(jl => jl.Debit).HasPrecision(18, 2);
            e.Property(jl => jl.Credit).HasPrecision(18, 2);

            e.HasOne(jl => jl.JournalEntry)
                .WithMany(j => j.Lines)
                .HasForeignKey(jl => jl.JournalEntryId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(jl => jl.Account)
                .WithMany(a => a.JournalLines)
                .HasForeignKey(jl => jl.AccountId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Voucher
        modelBuilder.Entity<Voucher>(e =>
        {
            e.HasIndex(v => v.VoucherNo).IsUnique();
            e.Property(v => v.Amount).HasPrecision(18, 2);

            e.HasOne(v => v.Party)
                .WithMany(p => p.Vouchers)
                .HasForeignKey(v => v.PartyId)
                .OnDelete(DeleteBehavior.SetNull);

            e.HasOne(v => v.Invoice)
                .WithMany(i => i.Vouchers)
                .HasForeignKey(v => v.InvoiceId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
