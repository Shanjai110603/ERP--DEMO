using System;
using System.Collections.Generic;

namespace ERP.Domain.Entities;

public class EquipmentItem
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Unit { get; set; } = "Nos"; // "Nos", "Sets", "Sq.Ft", "Meters"
    public string TrackingMode { get; set; } = "BULK"; // "BULK" | "SERIALIZED"
    public string? SerialNumbersJson { get; set; }

    public int TotalOwned { get; set; } = 0;
    public int YardAvailable { get; set; } = 0;
    public int OutOnRent { get; set; } = 0;
    public int UnderRepair { get; set; } = 0;
    public int LostScrapped { get; set; } = 0;
    public int LowStockThreshold { get; set; } = 10;

    public decimal DailyRate { get; set; } = 0m;
    public decimal WeeklyRate { get; set; } = 0m;
    public decimal MonthlyRate { get; set; } = 0m;
    public int MinRentalDays { get; set; } = 1;
    public decimal ReplacementCost { get; set; } = 0m;
    public decimal DefaultRepairFee { get; set; } = 0m;

    public string TaxGroupId { get; set; } = string.Empty;
    public TaxGroup? TaxGroup { get; set; }
    public decimal? CustomGstRate { get; set; }
    public bool IsArchived { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<StockLedger> StockLedgerEntries { get; set; } = new();
    public List<EquipmentKitLine> KitLines { get; set; } = new();
    public List<UnifiedInvoiceLine> InvoiceLines { get; set; } = new();
    public List<RentalBatch> RentalBatches { get; set; } = new();
    public List<RepairLog> RepairLogs { get; set; } = new();
    public List<QuotationLine> QuotationLines { get; set; } = new();
}
