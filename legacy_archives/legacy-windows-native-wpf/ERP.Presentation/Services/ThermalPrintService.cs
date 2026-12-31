using System;
using System.IO;
using System.Printing;
using System.Text;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;

namespace ERP.Presentation.Services;

public class ThermalPrintService
{
    private readonly ICompanySettingsCache _settingsCache;

    public ThermalPrintService(ICompanySettingsCache settingsCache)
    {
        _settingsCache = settingsCache;
    }

    public void PrintDirect(UnifiedInvoice invoice)
    {
        var company = _settingsCache.Current;
        var printerName = company.ThermalPrinterName ?? "Generic / Text Only";

        var doc = new FlowDocument
        {
            PageWidth = 302, // 80mm in WPF device independent pixels (80mm / 25.4 * 96 ≈ 302px)
            PagePadding = new Thickness(10),
            ColumnWidth = 302,
            FontFamily = new FontFamily("Consolas, Courier New, Segoe UI"),
            FontSize = 10
        };

        var pHeader = new Paragraph();
        pHeader.TextAlignment = TextAlignment.Center;
        pHeader.Inlines.Add(new Bold(new Run(company.CompanyName + "\n")) { FontSize = 13 });
        if (!string.IsNullOrEmpty(company.Tagline))
            pHeader.Inlines.Add(new Run(company.Tagline + "\n") { FontSize = 8 });
        pHeader.Inlines.Add(new Run(company.Address + ", " + company.City + "\n") { FontSize = 8 });
        pHeader.Inlines.Add(new Run($"GSTIN: {company.Gstin} Ph: {company.Phone}\n") { FontSize = 8 });
        pHeader.Inlines.Add(new Run(new string('-', 36) + "\n"));

        var title = invoice.DocType == Domain.Enums.DocType.DELIVERY_CHALLAN ? "DELIVERY GATE PASS" : "TAX INVOICE & GATE PASS";
        pHeader.Inlines.Add(new Bold(new Run(title + "\n")) { FontSize = 11 });
        pHeader.Inlines.Add(new Run($"Doc No: {invoice.DocumentNo}\n"));
        if (!string.IsNullOrEmpty(invoice.GatePassNo))
            pHeader.Inlines.Add(new Run($"Gate Pass: {invoice.GatePassNo}\n"));
        pHeader.Inlines.Add(new Run($"Date: {invoice.DispatchDate:dd/MM/yyyy HH:mm}\n"));
        if (!string.IsNullOrEmpty(invoice.VehicleNo))
            pHeader.Inlines.Add(new Run($"Vehicle: {invoice.VehicleNo}\n"));
        pHeader.Inlines.Add(new Run(new string('-', 36)));
        doc.Blocks.Add(pHeader);

        // Contractor
        var pParty = new Paragraph();
        pParty.Inlines.Add(new Bold(new Run($"Customer: {invoice.Party?.Name ?? "Cash"}\n")));
        if (invoice.Site != null)
            pParty.Inlines.Add(new Run($"Site: {invoice.Site.SiteName}\n"));
        pParty.Inlines.Add(new Run(new string('-', 36)));
        doc.Blocks.Add(pParty);

        // Lines
        var pLines = new Paragraph();
        foreach (var l in invoice.Lines)
        {
            pLines.Inlines.Add(new Bold(new Run($"{l.Description}\n")));
            pLines.Inlines.Add(new Run($"  Qty: {l.BilledQty} x {l.BilledDays}d @ Rs.{l.Rate:0.##} = Rs.{l.LineTotal:0.##}\n"));
        }
        pLines.Inlines.Add(new Run(new string('-', 36)));
        doc.Blocks.Add(pLines);

        // Totals
        var pTotals = new Paragraph();
        pTotals.TextAlignment = TextAlignment.Right;
        pTotals.Inlines.Add(new Run($"Subtotal: Rs. {invoice.Subtotal:N2}\n"));
        if (_settingsCache.IsGstEnabled && (invoice.TotalCgst + invoice.TotalSgst + invoice.TotalIgst) > 0)
        {
            if (invoice.IsInterState)
                pTotals.Inlines.Add(new Run($"IGST: Rs. {invoice.TotalIgst:N2}\n"));
            else
            {
                pTotals.Inlines.Add(new Run($"CGST: Rs. {invoice.TotalCgst:N2}\n"));
                pTotals.Inlines.Add(new Run($"SGST: Rs. {invoice.TotalSgst:N2}\n"));
            }
        }
        if (invoice.TransportFee > 0)
            pTotals.Inlines.Add(new Run($"Transport: Rs. {invoice.TransportFee:N2}\n"));
        if (invoice.HamaliFee > 0)
            pTotals.Inlines.Add(new Run($"Hamali: Rs. {invoice.HamaliFee:N2}\n"));
        pTotals.Inlines.Add(new Bold(new Run($"Grand Total: Rs. {invoice.GrandTotal:N2}\n")) { FontSize = 12 });
        pTotals.Inlines.Add(new Run($"Paid: Rs. {invoice.PaidAmount:N2}\n"));
        pTotals.Inlines.Add(new Bold(new Run($"Balance Due: Rs. {(invoice.GrandTotal - invoice.PaidAmount):N2}\n")));
        doc.Blocks.Add(pTotals);

        // Footer
        var pFooter = new Paragraph();
        pFooter.TextAlignment = TextAlignment.Center;
        pFooter.Inlines.Add(new Run(new string('-', 36) + "\n"));
        pFooter.Inlines.Add(new Run("Thank you for your business!\n\n\n"));
        pFooter.Inlines.Add(new Run("Customer Sign: _______________\n"));
        doc.Blocks.Add(pFooter);

        // Print Document
        try
        {
            var printServer = new LocalPrintServer();
            PrintQueue? queue = null;

            foreach (var q in printServer.GetPrintQueues())
            {
                if (q.Name.Equals(printerName, StringComparison.OrdinalIgnoreCase))
                {
                    queue = q;
                    break;
                }
            }

            queue ??= LocalPrintServer.GetDefaultPrintQueue();

            var dlg = new PrintDialog();
            dlg.PrintQueue = queue;
            var paginator = ((IDocumentPaginatorSource)doc).DocumentPaginator;
            dlg.PrintDocument(paginator, $"Receipt-{invoice.DocumentNo}");
        }
        catch (Exception ex)
        {
            // If physical printer is unavailable, fallback to standard print dialog
            var dlg = new PrintDialog();
            if (dlg.ShowDialog() == true)
            {
                var paginator = ((IDocumentPaginatorSource)doc).DocumentPaginator;
                dlg.PrintDocument(paginator, $"Receipt-{invoice.DocumentNo}");
            }
        }
    }
}
