using System;
using ERP.Domain.Enums;

namespace ERP.Domain.Entities;

public class Voucher
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string VoucherNo { get; set; } = string.Empty;
    public VoucherType VoucherType { get; set; } = VoucherType.RECEIPT;
    public PaymentMode PaymentMode { get; set; } = PaymentMode.UPI;

    public string? PartyId { get; set; }
    public Party? Party { get; set; }

    public string? InvoiceId { get; set; }
    public UnifiedInvoice? Invoice { get; set; }

    public decimal Amount { get; set; } = 0m;
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public DateTime? PdcDate { get; set; }
    public string? ChequeNo { get; set; }
    public string? ChequeBank { get; set; }
    public string? ChequeStatus { get; set; } // CLEARED | PENDING_PDC | BOUNCED
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VendorPurchase
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? BillNo { get; set; }
    public string VendorName { get; set; } = string.Empty;
    public string? VendorGstin { get; set; }
    public DateTime PurchaseDate { get; set; } = DateTime.UtcNow;
    public decimal TotalAmount { get; set; } = 0m;
    public decimal GstAmount { get; set; } = 0m;
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class RepairLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string ItemId { get; set; } = string.Empty;
    public EquipmentItem? Item { get; set; }

    public int DamagedQty { get; set; }
    public int RepairedQty { get; set; } = 0;
    public string DamageDescription { get; set; } = string.Empty;
    public decimal RepairCost { get; set; } = 0m;
    public string? VendorOrTechnician { get; set; }
    public RepairStatus Status { get; set; } = RepairStatus.IN_BAY;
    public DateTime ReceivedDate { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class AuditLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Action { get; set; } = string.Empty; // CREATE | UPDATE | DELETE | DISPATCH | RETURN | INVOICE | PAYMENT | ADJUST
    public string EntityType { get; set; } = string.Empty; // EQUIPMENT | INVOICE | PARTY | VOUCHER | SETTINGS | STOCK
    public string EntityId { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string? BeforeJson { get; set; }
    public string? AfterJson { get; set; }
    public string? UserId { get; set; }
    public string? UserName { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
