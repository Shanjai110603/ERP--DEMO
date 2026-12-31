using System;
using System.Collections.ObjectModel;
using System.Linq;
using System.Threading.Tasks;
using System.Windows;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;

namespace ERP.Presentation.ViewModels;

public partial class EquipmentViewModel : ObservableObject
{
    private readonly IEquipmentService _equipmentService;

    [ObservableProperty]
    private string _searchText = string.Empty;

    [ObservableProperty]
    private bool _isLoading = false;

    [ObservableProperty]
    private bool _isCreateDialogOpen = false;

    [ObservableProperty]
    private bool _isAdjustDialogOpen = false;

    [ObservableProperty]
    private EquipmentItem? _selectedItem;

    // Create Item Form
    [ObservableProperty]
    private string _newSku = string.Empty;

    [ObservableProperty]
    private string _newName = string.Empty;

    [ObservableProperty]
    private string _newUnit = "Nos";

    [ObservableProperty]
    private int _newTotalOwned = 0;

    [ObservableProperty]
    private decimal _newDailyRate = 0m;

    [ObservableProperty]
    private decimal _newMonthlyRate = 0m;

    // Adjust Stock Form
    [ObservableProperty]
    private int _adjustDeltaQty = 0;

    [ObservableProperty]
    private string _adjustReason = "Purchase / Yard Stock Count";

    public ObservableCollection<EquipmentItem> Items { get; } = new();

    public EquipmentViewModel(IEquipmentService equipmentService)
    {
        _equipmentService = equipmentService;
        _ = LoadItemsAsync();
    }

    [RelayCommand]
    public async Task LoadItemsAsync()
    {
        IsLoading = true;
        try
        {
            var list = await _equipmentService.GetAllAsync(SearchText);
            Items.Clear();
            foreach (var item in list) Items.Add(item);
        }
        finally
        {
            IsLoading = false;
        }
    }

    [RelayCommand]
    public void OpenCreateDialog()
    {
        NewSku = $"SKU-{DateTime.Now.Ticks % 10000}";
        NewName = string.Empty;
        NewUnit = "Nos";
        NewTotalOwned = 0;
        NewDailyRate = 0m;
        NewMonthlyRate = 0m;
        IsCreateDialogOpen = true;
    }

    [RelayCommand]
    public async Task SaveNewItemAsync()
    {
        if (string.IsNullOrWhiteSpace(NewName))
        {
            MessageBox.Show("Please enter equipment name.", "Validation", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        var item = new EquipmentItem
        {
            Sku = NewSku,
            Name = NewName,
            Unit = NewUnit,
            TotalOwned = NewTotalOwned,
            YardAvailable = NewTotalOwned,
            DailyRate = NewDailyRate,
            MonthlyRate = NewMonthlyRate,
            TaxGroupId = "default" // Will be attached to standard tax group in service or db
        };

        await _equipmentService.CreateAsync(item);
        IsCreateDialogOpen = false;
        await LoadItemsAsync();
    }

    [RelayCommand]
    public void OpenAdjustDialog(EquipmentItem? item)
    {
        if (item == null) return;
        SelectedItem = item;
        AdjustDeltaQty = 10;
        AdjustReason = "Manual Yard Count Adjustment";
        IsAdjustDialogOpen = true;
    }

    [RelayCommand]
    public async Task SaveStockAdjustmentAsync()
    {
        if (SelectedItem == null || AdjustDeltaQty == 0) return;

        await _equipmentService.AdjustStockAsync(SelectedItem.Id, AdjustDeltaQty, AdjustReason);
        IsAdjustDialogOpen = false;
        await LoadItemsAsync();
    }
}

public partial class PartiesViewModel : ObservableObject
{
    private readonly IPartiesService _partiesService;

    [ObservableProperty]
    private string _searchText = string.Empty;

    [ObservableProperty]
    private bool _isLoading = false;

    [ObservableProperty]
    private bool _isCreateDialogOpen = false;

    [ObservableProperty]
    private Party? _selectedParty;

    // Create Party Form
    [ObservableProperty]
    private string _newName = string.Empty;

    [ObservableProperty]
    private string _newContactPerson = string.Empty;

    [ObservableProperty]
    private string _newPhone = string.Empty;

    [ObservableProperty]
    private string _newGstin = string.Empty;

    [ObservableProperty]
    private string _newAddress = string.Empty;

    public ObservableCollection<Party> Parties { get; } = new();

    public PartiesViewModel(IPartiesService partiesService)
    {
        _partiesService = partiesService;
        _ = LoadPartiesAsync();
    }

    [RelayCommand]
    public async Task LoadPartiesAsync()
    {
        IsLoading = true;
        try
        {
            var list = await _partiesService.GetAllAsync(SearchText);
            Parties.Clear();
            foreach (var p in list) Parties.Add(p);
        }
        finally
        {
            IsLoading = false;
        }
    }

    [RelayCommand]
    public void OpenCreateDialog()
    {
        NewName = string.Empty;
        NewContactPerson = string.Empty;
        NewPhone = string.Empty;
        NewGstin = string.Empty;
        NewAddress = string.Empty;
        IsCreateDialogOpen = true;
    }

    [RelayCommand]
    public async Task SaveNewPartyAsync()
    {
        if (string.IsNullOrWhiteSpace(NewName) || string.IsNullOrWhiteSpace(NewPhone))
        {
            MessageBox.Show("Contractor name and phone are required.", "Validation", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        var party = new Party
        {
            Name = NewName,
            ContactPerson = NewContactPerson,
            Phone = NewPhone,
            Gstin = NewGstin,
            Address = NewAddress
        };

        await _partiesService.CreateAsync(party);
        IsCreateDialogOpen = false;
        await LoadPartiesAsync();
    }
}
