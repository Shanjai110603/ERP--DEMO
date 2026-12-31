using System;

namespace ERP.Domain.Entities;

public class CreditDebitNote
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string NoteNo { get; set; } = string.Empty;
    public string NoteType { get; set; } = "CREDIT_NOTE"; // CREDIT_NOTE | DEBIT_NOTE
    public string InvoiceId { get; set; } = string.Empty;
    public UnifiedInvoice? Invoice { get; set; }
    public string PartyId { get; set; } = string.Empty;
    public Party? Party { get; set; }

    public string Reason { get; set; } = string.Empty;
    public decimal TaxableAmount { get; set; } = 0m;
    public decimal GstPct { get; set; } = 18m;
    public decimal Cgst { get; set; } = 0m;
    public decimal Sgst { get; set; } = 0m;
    public decimal Igst { get; set; } = 0m;
    public decimal TotalAmount { get; set; } = 0m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
