using System;

namespace ERP.Domain.Entities;

public class RentalBatch
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string PartyId { get; set; } = string.Empty;
    public Party? Party { get; set; }
    public string? SiteId { get; set; }
    public PartySite? Site { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public EquipmentItem? Item { get; set; }

    public string? SourceInvoiceId { get; set; } // Reference to UnifiedInvoice
    public int InitialQty { get; set; }
    public int OpenQty { get; set; }
    public DateTime StartDate { get; set; } = DateTime.UtcNow;
    public DateTime LastBilledDate { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedDate { get; set; }
    public decimal AgreedDailyRate { get; set; } = 0m;
    public int MinRentalDays { get; set; } = 1;
    public string Status { get; set; } = "ACTIVE"; // ACTIVE | CLOSED

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
