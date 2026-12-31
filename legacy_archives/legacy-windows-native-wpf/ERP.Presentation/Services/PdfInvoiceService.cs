using System;
using System.IO;
using System.Threading.Tasks;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Domain.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace ERP.Presentation.Services;

public class PdfInvoiceService
{
    private readonly ICompanySettingsCache _settingsCache;

    public PdfInvoiceService(ICompanySettingsCache settingsCache)
    {
        _settingsCache = settingsCache;
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public byte[] GenerateInvoicePdf(UnifiedInvoice invoice)
    {
        var company = _settingsCache.Current;

        var title = invoice.DocType switch
        {
            DocType.DELIVERY_CHALLAN => "DELIVERY CHALLAN",
            DocType.BILL_OF_SUPPLY => "BILL OF SUPPLY-CUM-DELIVERY CHALLAN",
            DocType.ESTIMATE => "ESTIMATE-CUM-DELIVERY CHALLAN",
            _ => "TAX INVOICE-CUM-DELIVERY CHALLAN"
        };

        var doc = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(20);
                page.PageColor(Colors.White);
                page.DefaultTextStyle(x => x.FontSize(9).FontFamily("Segoe UI"));

                page.Header().Column(col =>
                {
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text(company.CompanyName).FontSize(16).Bold().FontColor("#16A34A");
                            c.Item().Text(company.Tagline ?? "").FontSize(9).FontColor("#64748B");
                            c.Item().Text(company.Address + ", " + company.City + ", " + company.State + " - " + company.StateCode);
                            c.Item().Text($"GSTIN: {company.Gstin} | PAN: {company.Pan} | Phone: {company.Phone}");
                        });

                        row.ConstantItem(200).AlignRight().Column(c =>
                        {
                            c.Item().Text(title).FontSize(11).Bold().FontColor("#0F172A");
                            c.Item().Text($"Doc No: {invoice.DocumentNo}").Bold();
                            if (_settingsCache.IsGatePassEnabled && !string.IsNullOrEmpty(invoice.GatePassNo))
                                c.Item().Text($"Gate Pass: {invoice.GatePassNo}");
                            c.Item().Text($"Date: {invoice.DispatchDate:dd/MM/yyyy}");
                            if (!string.IsNullOrEmpty(invoice.VehicleNo))
                                c.Item().Text($"Vehicle: {invoice.VehicleNo}");
                        });
                    });

                    col.Item().PaddingVertical(5).LineHorizontal(1).LineColor("#E2E8F0");

                    // Contractor & Site
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Border(1).BorderColor("#E2E8F0").Padding(8).Column(c =>
                        {
                            c.Item().Text("BILLED TO / CONTRACTOR:").FontSize(8).Bold().FontColor("#64748B");
                            c.Item().Text(invoice.Party?.Name ?? "Cash Contractor").Bold().FontSize(10);
                            c.Item().Text(invoice.Party?.Address ?? "");
                            c.Item().Text($"Phone: {invoice.Party?.Phone ?? "-"} | GSTIN: {invoice.Party?.Gstin ?? "Unregistered"}");
                        });

                        if (invoice.Site != null)
                        {
                            row.ConstantItem(10);
                            row.RelativeItem().Border(1).BorderColor("#E2E8F0").Padding(8).Column(c =>
                            {
                                c.Item().Text("SHIPPED TO / SITE WORK:").FontSize(8).Bold().FontColor("#64748B");
                                c.Item().Text(invoice.Site.SiteName).Bold().FontSize(10);
                                c.Item().Text(invoice.Site.Address);
                                c.Item().Text($"Engr: {invoice.Site.SiteEngineerName ?? "-"} ({invoice.Site.SiteEngineerPhone ?? "-"})");
                            });
                        }
                    });

                    col.Item().Height(8);
                });

                page.Content().Column(col =>
                {
                    col.Item().Table(table =>
                    {
                        table.ColumnsDefinition(columns =>
                        {
                            columns.ConstantColumn(25); // #
                            columns.RelativeColumn(3);  // Item
                            if (_settingsCache.IsHsnCodeEnabled)
                                columns.ConstantColumn(50); // HSN
                            if (_settingsCache.IsGatePassEnabled)
                                columns.ConstantColumn(45); // Sent
                            columns.ConstantColumn(45); // Billed
                            columns.ConstantColumn(35); // Days
                            columns.ConstantColumn(50); // Rate
                            if (_settingsCache.IsGstEnabled)
                                columns.ConstantColumn(40); // GST%
                            columns.ConstantColumn(65); // Total
                        });

                        table.Header(header =>
                        {
                            header.Cell().Background("#F1F5F9").Padding(4).Text("#").Bold();
                            header.Cell().Background("#F1F5F9").Padding(4).Text("Particulars / Equipment").Bold();
                            if (_settingsCache.IsHsnCodeEnabled)
                                header.Cell().Background("#F1F5F9").Padding(4).Text("HSN").Bold();
                            if (_settingsCache.IsGatePassEnabled)
                                header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("Sent").Bold();
                            header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("Billed").Bold();
                            header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("Days").Bold();
                            header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("Rate").Bold();
                            if (_settingsCache.IsGstEnabled)
                                header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("GST").Bold();
                            header.Cell().Background("#F1F5F9").Padding(4).AlignRight().Text("Amount").Bold();
                        });

                        int idx = 1;
                        foreach (var l in invoice.Lines)
                        {
                            var bg = idx % 2 == 0 ? "#F8FAFC" : "#FFFFFF";
                            table.Cell().Background(bg).Padding(4).Text(idx.ToString());
                            table.Cell().Background(bg).Padding(4).Text(l.Description);
                            if (_settingsCache.IsHsnCodeEnabled)
                                table.Cell().Background(bg).Padding(4).Text(l.HsnSacCode);
                            if (_settingsCache.IsGatePassEnabled)
                                table.Cell().Background(bg).Padding(4).AlignRight().Text(l.QtyDispatched.ToString());
                            table.Cell().Background(bg).Padding(4).AlignRight().Text(l.BilledQty.ToString("0.##"));
                            table.Cell().Background(bg).Padding(4).AlignRight().Text(l.BilledDays.ToString());
                            table.Cell().Background(bg).Padding(4).AlignRight().Text($"₹{l.Rate:N2}");
                            if (_settingsCache.IsGstEnabled)
                                table.Cell().Background(bg).Padding(4).AlignRight().Text($"{l.AppliedGstPct}%");
                            table.Cell().Background(bg).Padding(4).AlignRight().Text($"₹{l.LineTotal:N2}");
                            idx++;
                        }
                    });

                    col.Item().PaddingTop(10).Row(row =>
                    {
                        row.RelativeItem().Column(c =>
                        {
                            c.Item().Text("Terms & Conditions:").Bold().FontSize(8);
                            c.Item().Text(company.TermsAndConditions).FontSize(7).FontColor("#64748B");
                            c.Item().PaddingTop(5).Text($"Bank: {company.BankName} | A/C: {company.AccountNo} | IFSC: {company.Ifsc}").Bold().FontSize(8);
                        });

                        row.ConstantItem(220).Column(c =>
                        {
                            c.Item().Row(r => { r.RelativeItem().Text("Taxable Subtotal:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.Subtotal:N2}"); });

                            if (_settingsCache.IsTransportFeeEnabled && invoice.TransportFee > 0)
                                c.Item().Row(r => { r.RelativeItem().Text("Transport Fee:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.TransportFee:N2}"); });

                            if (_settingsCache.IsHamaliFeeEnabled && invoice.HamaliFee > 0)
                                c.Item().Row(r => { r.RelativeItem().Text("Hamali Fee:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.HamaliFee:N2}"); });

                            if (_settingsCache.IsGstEnabled)
                            {
                                if (invoice.IsInterState)
                                    c.Item().Row(r => { r.RelativeItem().Text("IGST Output:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.TotalIgst:N2}"); });
                                else
                                {
                                    c.Item().Row(r => { r.RelativeItem().Text("CGST Output:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.TotalCgst:N2}"); });
                                    c.Item().Row(r => { r.RelativeItem().Text("SGST Output:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.TotalSgst:N2}"); });
                                }
                            }

                            if (_settingsCache.IsRoundOffEnabled && invoice.RoundOff != 0)
                                c.Item().Row(r => { r.RelativeItem().Text("Round Off:"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.RoundOff:N2}"); });

                            c.Item().PaddingVertical(2).LineHorizontal(1);
                            c.Item().Row(r => { r.RelativeItem().Text("Grand Total:").Bold().FontSize(11); r.ConstantItem(80).AlignRight().Text($"₹{invoice.GrandTotal:N2}").Bold().FontSize(11); });
                            c.Item().Row(r => { r.RelativeItem().Text("Paid Amount:").FontColor("#16A34A"); r.ConstantItem(80).AlignRight().Text($"₹{invoice.PaidAmount:N2}").FontColor("#16A34A"); });
                            c.Item().Row(r => { r.RelativeItem().Text("Balance Due:").Bold().FontColor("#DC2626"); r.ConstantItem(80).AlignRight().Text($"₹{(invoice.GrandTotal - invoice.PaidAmount):N2}").Bold().FontColor("#DC2626"); });
                        });
                    });
                });

                page.Footer().Row(row =>
                {
                    row.RelativeItem().Column(c =>
                    {
                        c.Item().Text("Receiver's Signature & Stamp: ______________________").FontSize(8);
                        if (!string.IsNullOrEmpty(invoice.ReceiverName))
                            c.Item().Text($"Received by: {invoice.ReceiverName} ({invoice.ReceiverPhone})").FontSize(8);
                    });

                    row.RelativeItem().AlignRight().Column(c =>
                    {
                        c.Item().Text($"For {company.CompanyName}").Bold().FontSize(8);
                        c.Item().Height(25);
                        c.Item().Text("Authorized Signatory").FontSize(8);
                    });
                });
            });
        });

        return doc.GeneratePdf();
    }
}
