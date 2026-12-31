using System;
using System.Collections.Generic;
using ERP.Domain.Enums;

namespace ERP.Domain.Entities;

public class Quotation
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string QuoteNumber { get; set; } = string.Empty;
    public string PartyId { get; set; } = string.Empty;
    public Party? Party { get; set; }
    public string? SiteId { get; set; }
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public DateTime? ValidUntil { get; set; }
    public decimal TransportFee { get; set; } = 0m;
    public decimal CautionDeposit { get; set; } = 0m;
    public QuotationStatus Status { get; set; } = QuotationStatus.ACTIVE;
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<QuotationLine> Lines { get; set; } = new();
}

public class QuotationLine
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string QuotationId { get; set; } = string.Empty;
    public Quotation? Quotation { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public EquipmentItem? Item { get; set; }
    public int Qty { get; set; } = 1;
    public decimal AgreedDailyRate { get; set; } = 0m;
    public decimal AgreedMonthlyRate { get; set; } = 0m;
    public int MinRentalDays { get; set; } = 1;
}
