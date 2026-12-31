using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using ERP.Domain.Entities;
using ERP.Domain.Enums;

namespace ERP.Application.Interfaces;

public class CreateUnifiedInvoiceDto
{
    public DocType DocType { get; set; } = DocType.TAX_INVOICE;
    public string PartyId { get; set; } = string.Empty;
    public string? SiteId { get; set; }

    // Dispatch Fields
    public DispatchType DispatchType { get; set; } = DispatchType.OUTWARD;
    public DateTime DispatchDate { get; set; } = DateTime.UtcNow;
    public string? VehicleNo { get; set; }
    public string? DriverName { get; set; }
    public string? DriverPhone { get; set; }
    public string? ReceiverName { get; set; }
    public string? ReceiverPhone { get; set; }
    public string? ReceiverSignature { get; set; }

    // Billing Fields
    public TaxMode TaxMode { get; set; } = TaxMode.EXCLUSIVE;
    public DateTime BillingFrom { get; set; } = DateTime.UtcNow;
    public DateTime BillingTo { get; set; } = DateTime.UtcNow;
    public bool IsInterState { get; set; } = false;
    public decimal? WholeBillGstOverride { get; set; }
    public decimal TransportFee { get; set; } = 0m;
    public decimal HamaliFee { get; set; } = 0m;
    public string? Notes { get; set; }

    public List<CreateInvoiceLineDto> Lines { get; set; } = new();
}

public class CreateInvoiceLineDto
{
    public string? ItemId { get; set; }
    public string Description { get; set; } = string.Empty;
    public string Section { get; set; } = "RENTAL";
    public int QtyDispatched { get; set; } = 0;
    public decimal BilledQty { get; set; } = 1m;
    public int BilledDays { get; set; } = 1;
    public decimal Rate { get; set; } = 0m;
    public string HsnSacCode { get; set; } = "997312";
    public decimal AppliedGstPct { get; set; } = 18m;
}

public interface IUnifiedInvoiceService
{
    Task<List<UnifiedInvoice>> GetAllAsync(string? search = null, DocType? docType = null);
    Task<UnifiedInvoice?> GetByIdAsync(string id);
    Task<UnifiedInvoice> CreateInvoiceAsync(CreateUnifiedInvoiceDto dto);
    Task<bool> RecordPaymentAsync(string invoiceId, decimal amount, PaymentMode mode, string? referenceNo = null);
    Task<bool> UpdateDispatchStatusAsync(string invoiceId, DispatchStatus status);
    Task<bool> SignInvoiceAsync(string invoiceId, string signatureBase64, string receiverName, string receiverPhone);
}
