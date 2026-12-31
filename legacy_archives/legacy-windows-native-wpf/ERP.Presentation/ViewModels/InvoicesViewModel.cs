using System;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Domain.Enums;
using ERP.Presentation.Services;

namespace ERP.Presentation.ViewModels;

public partial class InvoicesViewModel : ObservableObject
{
    private readonly IUnifiedInvoiceService _invoiceService;
    private readonly IPartiesService _partiesService;
    private readonly IEquipmentService _equipmentService;
    private readonly ICompanySettingsCache _settingsCache;
    private readonly ThermalPrintService _thermalPrintService;
    private readonly PdfInvoiceService _pdfService;

    [ObservableProperty]
    private string _searchText = string.Empty;

    [ObservableProperty]
    private UnifiedInvoice? _selectedInvoice;

    [ObservableProperty]
    private bool _isLoading = false;

    [ObservableProperty]
    private bool _isCreateDialogOpen = false;

    [ObservableProperty]
    private bool _isPaymentDialogOpen = false;

    // ── Payment Dialog Properties ──
    [ObservableProperty]
    private decimal _paymentAmount;

    [ObservableProperty]
    private PaymentMode _selectedPaymentMode = PaymentMode.UPI;

    [ObservableProperty]
    private string _paymentReference = string.Empty;

    // ── Create Dialog Properties ──
    [ObservableProperty]
    private Party? _newParty;

    [ObservableProperty]
    private PartySite? _newSite;

    [ObservableProperty]
    private DocType _newDocType = DocType.TAX_INVOICE;

    [ObservableProperty]
    private DispatchType _newDispatchType = DispatchType.OUTWARD;

    [ObservableProperty]
    private string _newVehicleNo = string.Empty;

    [ObservableProperty]
    private string _newDriverName = string.Empty;

    [ObservableProperty]
    private string _newDriverPhone = string.Empty;

    [ObservableProperty]
    private DateTime _newBillingFrom = DateTime.Today;

    [ObservableProperty]
    private DateTime _newBillingTo = DateTime.Today.AddDays(30);

    [ObservableProperty]
    private decimal _newTransportFee = 0m;

    [ObservableProperty]
    private decimal _newHamaliFee = 0m;

    [ObservableProperty]
    private bool _newIsInterState = false;

    public ObservableCollection<UnifiedInvoice> Invoices { get; } = new();
    public ObservableCollection<Party> PartiesList { get; } = new();
    public ObservableCollection<EquipmentItem> EquipmentList { get; } = new();
    public ObservableCollection<CreateInvoiceLineDto> NewLines { get; } = new();

    // Feature Toggles from Settings Cache
    public bool IsGatePassEnabled => _settingsCache.IsGatePassEnabled;
    public bool IsGstEnabled => _settingsCache.IsGstEnabled;
    public bool IsTransportFeeEnabled => _settingsCache.IsTransportFeeEnabled;
    public bool IsHamaliFeeEnabled => _settingsCache.IsHamaliFeeEnabled;

    public InvoicesViewModel(
        IUnifiedInvoiceService invoiceService,
        IPartiesService partiesService,
        IEquipmentService equipmentService,
        ICompanySettingsCache settingsCache,
        ThermalPrintService thermalPrintService,
        PdfInvoiceService pdfService)
    {
        _invoiceService = invoiceService;
        _partiesService = partiesService;
        _equipmentService = equipmentService;
        _settingsCache = settingsCache;
        _thermalPrintService = thermalPrintService;
        _pdfService = pdfService;

        _ = LoadInvoicesAsync();
        _ = LoadMetadataAsync();
    }

    [RelayCommand]
    public async Task LoadInvoicesAsync()
    {
        IsLoading = true;
        try
        {
            var list = await _invoiceService.GetAllAsync(SearchText);
            Invoices.Clear();
            foreach (var inv in list)
            {
                Invoices.Add(inv);
            }
        }
        finally
        {
            IsLoading = false;
        }
    }

    [RelayCommand]
    public async Task LoadMetadataAsync()
    {
        var parties = await _partiesService.GetAllAsync();
        PartiesList.Clear();
        foreach (var p in parties) PartiesList.Add(p);

        var equip = await _equipmentService.GetAllAsync();
        EquipmentList.Clear();
        foreach (var e in equip) EquipmentList.Add(e);
    }

    [RelayCommand]
    public void OpenCreateDialog()
    {
        NewLines.Clear();
        NewLines.Add(new CreateInvoiceLineDto
        {
            Description = "Centering Steel Plates (3ft x 2ft)",
            QtyDispatched = 100,
            BilledQty = 100,
            BilledDays = 30,
            Rate = 1.50m,
            AppliedGstPct = 18m
        });

        NewParty = PartiesList.FirstOrDefault();
        NewSite = NewParty?.Sites.FirstOrDefault();
        IsCreateDialogOpen = true;
    }

    [RelayCommand]
    public void AddLineToNewInvoice()
    {
        NewLines.Add(new CreateInvoiceLineDto
        {
            Description = "Equipment Item",
            QtyDispatched = 1,
            BilledQty = 1,
            BilledDays = 30,
            Rate = 10m,
            AppliedGstPct = 18m
        });
    }

    [RelayCommand]
    public void RemoveLineFromNewInvoice(CreateInvoiceLineDto line)
    {
        NewLines.Remove(line);
    }

    [RelayCommand]
    public async Task SaveNewInvoiceAsync()
    {
        if (NewParty == null)
        {
            MessageBox.Show("Please select a customer/contractor.", "Validation", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        if (!NewLines.Any())
        {
            MessageBox.Show("Please add at least one line item.", "Validation", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        var dto = new CreateUnifiedInvoiceDto
        {
            DocType = NewDocType,
            PartyId = NewParty.Id,
            SiteId = NewSite?.Id,
            DispatchType = NewDispatchType,
            DispatchDate = DateTime.UtcNow,
            VehicleNo = NewVehicleNo,
            DriverName = NewDriverName,
            DriverPhone = NewDriverPhone,
            BillingFrom = NewBillingFrom,
            BillingTo = NewBillingTo,
            IsInterState = NewIsInterState,
            TransportFee = NewTransportFee,
            HamaliFee = NewHamaliFee,
            Lines = NewLines.ToList()
        };

        var created = await _invoiceService.CreateInvoiceAsync(dto);
        IsCreateDialogOpen = false;
        await LoadInvoicesAsync();

        MessageBox.Show($"Unified Document {created.DocumentNo} created successfully!", "Success", MessageBoxButton.OK, MessageBoxImage.Information);
    }

    [RelayCommand]
    public void OpenPaymentDialog(UnifiedInvoice? invoice)
    {
        if (invoice == null) return;
        SelectedInvoice = invoice;
        PaymentAmount = invoice.GrandTotal - invoice.PaidAmount;
        PaymentReference = $"Chq/UPI for {invoice.DocumentNo}";
        IsPaymentDialogOpen = true;
    }

    [RelayCommand]
    public async Task RecordPaymentAsync()
    {
        if (SelectedInvoice == null || PaymentAmount <= 0) return;

        await _invoiceService.RecordPaymentAsync(SelectedInvoice.Id, PaymentAmount, SelectedPaymentMode, PaymentReference);
        IsPaymentDialogOpen = false;
        await LoadInvoicesAsync();
    }

    [RelayCommand]
    public void PrintThermal(UnifiedInvoice? invoice)
    {
        if (invoice == null) return;
        _thermalPrintService.PrintDirect(invoice);
    }

    [RelayCommand]
    public void ExportPdf(UnifiedInvoice? invoice)
    {
        if (invoice == null) return;

        try
        {
            var pdfBytes = _pdfService.GenerateInvoicePdf(invoice);
            var tempPath = Path.Combine(Path.GetTempPath(), $"{invoice.DocumentNo.Replace('/', '_')}.pdf");
            File.WriteAllBytes(tempPath, pdfBytes);

            Process.Start(new ProcessStartInfo
            {
                FileName = tempPath,
                UseShellExecute = true
            });
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Failed to generate PDF: {ex.Message}", "Error", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }
}
