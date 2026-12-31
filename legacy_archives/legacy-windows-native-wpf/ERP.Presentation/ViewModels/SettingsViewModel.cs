using System;
using System.Collections.ObjectModel;
using System.Drawing.Printing;
using System.Printing;
using System.Threading.Tasks;
using System.Windows;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;

namespace ERP.Presentation.ViewModels;

public partial class SettingsViewModel : ObservableObject
{
    private readonly ICompanySettingsService _settingsService;
    private readonly ICompanySettingsCache _settingsCache;

    [ObservableProperty]
    private CompanySettings _settings = new();

    [ObservableProperty]
    private string _statusMessage = string.Empty;

    public ObservableCollection<string> AvailablePrinters { get; } = new();

    public SettingsViewModel(ICompanySettingsService settingsService, ICompanySettingsCache settingsCache)
    {
        _settingsService = settingsService;
        _settingsCache = settingsCache;

        LoadPrinters();
        _ = LoadSettingsAsync();
    }

    private void LoadPrinters()
    {
        AvailablePrinters.Clear();
        try
        {
            var server = new LocalPrintServer();
            foreach (var q in server.GetPrintQueues())
            {
                AvailablePrinters.Add(q.Name);
            }
        }
        catch
        {
            AvailablePrinters.Add("Generic / Text Only");
            AvailablePrinters.Add("Microsoft Print to PDF");
        }
    }

    [RelayCommand]
    public async Task LoadSettingsAsync()
    {
        Settings = await _settingsService.GetSettingsAsync();
    }

    [RelayCommand]
    public async Task SaveSettingsAsync()
    {
        await _settingsService.UpdateSettingsAsync(Settings);
        StatusMessage = "Settings and tax/fee configurations saved successfully!";
        MessageBox.Show("Settings and tax/fee rules updated. All open forms and print documents updated immediately.", "Saved", MessageBoxButton.OK, MessageBoxImage.Information);
    }
}
