using System;

namespace ERP.Domain.Entities;

public class CompanySettings
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string CompanyName { get; set; } = "ERP Demo Model";
    public string? Tagline { get; set; } = "Quality Scaffolding & Formwork Solutions";
    public string Address { get; set; } = "SF No. 142/1A, Edikarai Main Road";
    public string City { get; set; } = "Coimbatore";
    public string State { get; set; } = "Tamil Nadu";
    public string StateCode { get; set; } = "33";
    public string Gstin { get; set; } = "33AABCU9603R1ZM";
    public string Pan { get; set; } = "AABCU9603R";
    public string Phone { get; set; } = "+91 98422 12345";
    public string Email { get; set; } = "contact@erpdemomodel.com";
    public string BankName { get; set; } = "State Bank of India";
    public string AccountNo { get; set; } = "38112963918";
    public string Ifsc { get; set; } = "SBIN0003914";
    public string UpiId { get; set; } = "erpdemo@sbi";
    public string DcPrefix { get; set; } = "DC-";
    public string InvoicePrefix { get; set; } = "INV-";
    public int GraceHours { get; set; } = 2;
    public string TermsAndConditions { get; set; } = "1. Goods once delivered are subject to rental charges until safely returned.\n2. Damage or shortage will be assessed upon inward delivery and charged as per standard rates.\n3. Payment is due within 15 days from the invoice date.";
    public string? ThermalPrinterName { get; set; } = "Generic / Text Only";

    // ── Toggle System (Fees, Taxes, Features) ──
    public bool EnableGst { get; set; } = true;
    public bool EnableIgst { get; set; } = true;
    public bool EnableTransportFee { get; set; } = true;
    public bool EnableHamaliFee { get; set; } = true;
    public bool EnableDamageFee { get; set; } = true;
    public bool EnableShortageFee { get; set; } = true;
    public bool EnableCautionDeposit { get; set; } = true;
    public bool EnableRoundOff { get; set; } = true;
    public bool EnableRepairModule { get; set; } = true;
    public bool EnableHsnCode { get; set; } = true;
    public bool EnableQrCodeOnPrint { get; set; } = true;
    public bool EnableGatePassOnInvoice { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
