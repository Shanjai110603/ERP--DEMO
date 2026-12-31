using System;
using System.Collections.Generic;

namespace ERP.Domain.Entities;

public class Party
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string? ContactPerson { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string? Whatsapp { get; set; }
    public string? Gstin { get; set; }
    public string StateCode { get; set; } = "33";
    public string Address { get; set; } = string.Empty;
    public decimal CreditLimit { get; set; } = 0m;
    public decimal CautionDepositBalance { get; set; } = 0m;
    public bool IsArchived { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<PartySite> Sites { get; set; } = new();
    public List<Quotation> Quotations { get; set; } = new();
    public List<UnifiedInvoice> Invoices { get; set; } = new();
    public List<RentalBatch> RentalBatches { get; set; } = new();
    public List<CreditDebitNote> CreditDebitNotes { get; set; } = new();
    public List<Voucher> Vouchers { get; set; } = new();
}

public class PartySite
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string PartyId { get; set; } = string.Empty;
    public Party? Party { get; set; }
    public string SiteName { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string StateCode { get; set; } = "33";
    public string? SiteEngineerName { get; set; }
    public string? SiteEngineerPhone { get; set; }
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<UnifiedInvoice> Invoices { get; set; } = new();
    public List<RentalBatch> RentalBatches { get; set; } = new();
}
