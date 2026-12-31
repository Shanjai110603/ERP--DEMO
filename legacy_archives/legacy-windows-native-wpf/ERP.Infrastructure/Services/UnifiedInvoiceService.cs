using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Domain.Enums;
using ERP.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Services;

public class UnifiedInvoiceService : IUnifiedInvoiceService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;
    private readonly ICompanySettingsCache _settings;

    public UnifiedInvoiceService(IDbContextFactory<ErpDbContext> dbFactory, ICompanySettingsCache settings)
    {
        _dbFactory = dbFactory;
        _settings = settings;
    }

    public async Task<List<UnifiedInvoice>> GetAllAsync(string? search = null, DocType? docType = null)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var q = db.Invoices
            .Include(i => i.Party)
            .Include(i => i.Site)
            .Include(i => i.Lines)
            .AsQueryable();

        if (docType.HasValue)
        {
            q = q.Where(i => i.DocType == docType.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            q = q.Where(i => i.DocumentNo.ToLower().Contains(s) ||
                             (i.GatePassNo != null && i.GatePassNo.ToLower().Contains(s)) ||
                             (i.VehicleNo != null && i.VehicleNo.ToLower().Contains(s)) ||
                             i.Party.Name.ToLower().Contains(s));
        }

        return await q.OrderByDescending(i => i.CreatedAt).ToListAsync();
    }

    public async Task<UnifiedInvoice?> GetByIdAsync(string id)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.Invoices
            .Include(i => i.Party)
            .Include(i => i.Site)
            .Include(i => i.Lines)
                .ThenInclude(l => l.Item)
            .Include(i => i.Vouchers)
            .FirstOrDefaultAsync(i => i.Id == id);
    }

    public async Task<UnifiedInvoice> CreateInvoiceAsync(CreateUnifiedInvoiceDto dto)
    {
        using var db = await _dbFactory.CreateDbContextAsync();

        var cfg = _settings.Current;
        var year = DateTime.UtcNow.Year;
        var invCount = await db.Invoices.CountAsync() + 1;

        var docNo = $"{cfg.InvoicePrefix}{year}-{invCount.ToString().PadLeft(4, '0')}";
        var dcNo = $"{cfg.DcPrefix}{year}-{invCount.ToString().PadLeft(4, '0')}";

        var invoice = new UnifiedInvoice
        {
            DocumentNo = docNo,
            DocType = dto.DocType,
            PartyId = dto.PartyId,
            SiteId = dto.SiteId,
            GatePassNo = _settings.IsGatePassEnabled ? dcNo : null,
            DispatchType = dto.DispatchType,
            DispatchDate = dto.DispatchDate,
            VehicleNo = dto.VehicleNo,
            DriverName = dto.DriverName,
            DriverPhone = dto.DriverPhone,
            ReceiverName = dto.ReceiverName,
            ReceiverPhone = dto.ReceiverPhone,
            ReceiverSignature = dto.ReceiverSignature,
            SignedAt = !string.IsNullOrEmpty(dto.ReceiverSignature) ? DateTime.UtcNow : null,
            DispatchStatus = DispatchStatus.DISPATCHED,
            TaxMode = dto.TaxMode,
            BillingFrom = dto.BillingFrom,
            BillingTo = dto.BillingTo,
            IsInterState = dto.IsInterState,
            WholeBillGstOverride = dto.WholeBillGstOverride,
            TransportFee = _settings.IsTransportFeeEnabled ? dto.TransportFee : 0m,
            HamaliFee = _settings.IsHamaliFeeEnabled ? dto.HamaliFee : 0m,
            Notes = dto.Notes
        };

        decimal subtotal = 0m;
        decimal totalCgst = 0m;
        decimal totalSgst = 0m;
        decimal totalIgst = 0m;

        foreach (var l in dto.Lines)
        {
            var lineTaxable = l.BilledQty * l.BilledDays * l.Rate;
            subtotal += lineTaxable;

            decimal cgst = 0m, sgst = 0m, igst = 0m;
            decimal gstPct = _settings.IsGstEnabled && dto.TaxMode != TaxMode.EXEMPT ? l.AppliedGstPct : 0m;

            if (gstPct > 0)
            {
                if (dto.IsInterState && _settings.IsIgstEnabled)
                {
                    igst = Math.Round(lineTaxable * (gstPct / 100m), 2);
                    totalIgst += igst;
                }
                else
                {
                    var halfRate = gstPct / 2m;
                    cgst = Math.Round(lineTaxable * (halfRate / 100m), 2);
                    sgst = Math.Round(lineTaxable * (halfRate / 100m), 2);
                    totalCgst += cgst;
                    totalSgst += sgst;
                }
            }

            var lineTotal = lineTaxable + cgst + sgst + igst;

            var invLine = new UnifiedInvoiceLine
            {
                ItemId = l.ItemId,
                Description = l.Description,
                Section = l.Section,
                QtyDispatched = l.QtyDispatched,
                BilledQty = l.BilledQty,
                BilledDays = l.BilledDays,
                Rate = l.Rate,
                HsnSacCode = _settings.IsHsnCodeEnabled ? l.HsnSacCode : "",
                TaxableAmount = lineTaxable,
                AppliedGstPct = gstPct,
                CgstAmount = cgst,
                SgstAmount = sgst,
                IgstAmount = igst,
                LineTotal = lineTotal
            };

            invoice.Lines.Add(invLine);

            // Handle Yard Inventory Adjustment if ItemId is present
            if (!string.IsNullOrEmpty(l.ItemId) && l.QtyDispatched > 0)
            {
                var item = await db.EquipmentItems.FindAsync(l.ItemId);
                if (item != null)
                {
                    if (dto.DispatchType == DispatchType.OUTWARD)
                    {
                        item.YardAvailable = Math.Max(0, item.YardAvailable - l.QtyDispatched);
                        item.OutOnRent += l.QtyDispatched;

                        db.StockLedger.Add(new StockLedger
                        {
                            ItemId = item.Id,
                            PartyId = dto.PartyId,
                            SiteId = dto.SiteId,
                            MovementType = StockMovementType.OUTWARD,
                            DeltaQty = -l.QtyDispatched,
                            YardBalanceAfter = item.YardAvailable,
                            ReferenceNo = docNo,
                            Notes = $"Dispatched via {dcNo}"
                        });
                    }
                }
            }
        }

        invoice.Subtotal = subtotal;
        invoice.TotalCgst = totalCgst;
        invoice.TotalSgst = totalSgst;
        invoice.TotalIgst = totalIgst;

        var rawGrand = subtotal + totalCgst + totalSgst + totalIgst + invoice.TransportFee + invoice.HamaliFee;
        if (_settings.IsRoundOffEnabled)
        {
            var rounded = Math.Round(rawGrand);
            invoice.RoundOff = rounded - rawGrand;
            invoice.GrandTotal = rounded;
        }
        else
        {
            invoice.RoundOff = 0m;
            invoice.GrandTotal = rawGrand;
        }

        db.Invoices.Add(invoice);
        await db.SaveChangesAsync();

        return invoice;
    }

    public async Task<bool> RecordPaymentAsync(string invoiceId, decimal amount, PaymentMode mode, string? referenceNo = null)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var invoice = await db.Invoices.FindAsync(invoiceId);
        if (invoice == null) return false;

        invoice.PaidAmount += amount;
        if (invoice.PaidAmount >= invoice.GrandTotal)
        {
            invoice.PaymentStatus = PaymentStatus.PAID;
        }
        else if (invoice.PaidAmount > 0)
        {
            invoice.PaymentStatus = PaymentStatus.PARTIAL;
        }

        var count = await db.Vouchers.CountAsync() + 1;
        var voucherNo = $"RCT-{DateTime.UtcNow.Year}-{count.ToString().PadLeft(4, '0')}";

        var voucher = new Voucher
        {
            VoucherNo = voucherNo,
            VoucherType = VoucherType.RECEIPT,
            PaymentMode = mode,
            PartyId = invoice.PartyId,
            InvoiceId = invoice.Id,
            Amount = amount,
            Date = DateTime.UtcNow,
            ReferenceNo = referenceNo ?? $"Payment for {invoice.DocumentNo}",
            Notes = $"Receipt voucher against {invoice.DocumentNo}"
        };

        db.Vouchers.Add(voucher);
        await db.SaveChangesAsync();

        return true;
    }

    public async Task<bool> UpdateDispatchStatusAsync(string invoiceId, DispatchStatus status)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var invoice = await db.Invoices.FindAsync(invoiceId);
        if (invoice == null) return false;

        invoice.DispatchStatus = status;
        await db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> SignInvoiceAsync(string invoiceId, string signatureBase64, string receiverName, string receiverPhone)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var invoice = await db.Invoices.FindAsync(invoiceId);
        if (invoice == null) return false;

        invoice.ReceiverSignature = signatureBase64;
        invoice.ReceiverName = receiverName;
        invoice.ReceiverPhone = receiverPhone;
        invoice.SignedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return true;
    }
}
