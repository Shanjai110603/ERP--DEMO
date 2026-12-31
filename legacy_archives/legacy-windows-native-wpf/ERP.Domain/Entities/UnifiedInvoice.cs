using System;
using System.Collections.Generic;
using ERP.Domain.Enums;

namespace ERP.Domain.Entities;

public class UnifiedInvoice
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string DocumentNo { get; set; } = string.Empty; // e.g. "INV-2026-0001"
    public DocType DocType { get; set; } = DocType.TAX_INVOICE;

    // ── Party & Site ──
    public string PartyId { get; set; } = string.Empty;
    public Party? Party { get; set; }
    public string? SiteId { get; set; }
    public PartySite? Site { get; set; }

    // ── Dispatch / Gate Pass Fields ──
    public string? GatePassNo { get; set; } // Optional DC Number e.g. "DC-2026-0001"
    public DispatchType DispatchType { get; set; } = DispatchType.OUTWARD;
    public DateTime DispatchDate { get; set; } = DateTime.UtcNow;
    public string? VehicleNo { get; set; }
    public string? DriverName { get; set; }
    public string? DriverPhone { get; set; }
    public string? ReceiverName { get; set; }
    public string? ReceiverPhone { get; set; }
    public string? ReceiverSignature { get; set; } // Base64 signature image
    public DateTime? SignedAt { get; set; }
    public DispatchStatus DispatchStatus { get; set; } = DispatchStatus.COMPLETED;

    // ── Billing Fields ──
    public TaxMode TaxMode { get; set; } = TaxMode.EXCLUSIVE;
    public DateTime BillingFrom { get; set; } = DateTime.UtcNow;
    public DateTime BillingTo { get; set; } = DateTime.UtcNow;
    public bool IsInterState { get; set; } = false;
    public decimal? WholeBillGstOverride { get; set; }

    // ── Fees (Togglable via CompanySettings) ──
    public decimal TransportFee { get; set; } = 0m;
    public decimal HamaliFee { get; set; } = 0m;

    // ── Financial Totals ──
    public decimal Subtotal { get; set; } = 0m;
    public decimal TotalCgst { get; set; } = 0m;
    public decimal TotalSgst { get; set; } = 0m;
    public decimal TotalIgst { get; set; } = 0m;
    public decimal RoundOff { get; set; } = 0m;
    public decimal GrandTotal { get; set; } = 0m;
    public decimal PaidAmount { get; set; } = 0m;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.UNPAID;

    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<UnifiedInvoiceLine> Lines { get; set; } = new();
    public List<CreditDebitNote> CreditDebitNotes { get; set; } = new();
    public List<Voucher> Vouchers { get; set; } = new();
}

public class UnifiedInvoiceLine
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string InvoiceId { get; set; } = string.Empty;
    public UnifiedInvoice? Invoice { get; set; }

    public string? ItemId { get; set; }
    public EquipmentItem? Item { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Section { get; set; } = "RENTAL"; // RENTAL | TRANSPORT | HAMALI | DAMAGE | SHORTAGE | DEPOSIT_ADJUST

    // ── Dispatch Quantities (Gate Pass component) ──
    public int QtyDispatched { get; set; } = 0;
    public int QtyReturnedGood { get; set; } = 0;
    public int QtyReturnedDamaged { get; set; } = 0;
    public int QtyLost { get; set; } = 0;

    // ── Billing Quantities (Invoice component) ──
    public decimal BilledQty { get; set; } = 1m;
    public int BilledDays { get; set; } = 1;
    public decimal Rate { get; set; } = 0m;
    public string HsnSacCode { get; set; } = "997312";

    // ── Tax & Totals ──
    public decimal TaxableAmount { get; set; } = 0m;
    public decimal AppliedGstPct { get; set; } = 18m;
    public decimal CgstAmount { get; set; } = 0m;
    public decimal SgstAmount { get; set; } = 0m;
    public decimal IgstAmount { get; set; } = 0m;
    public decimal LineTotal { get; set; } = 0m;

    // ── Fees ──
    public decimal AppliedRepairFee { get; set; } = 0m;
    public decimal AppliedShortageFee { get; set; } = 0m;
}
