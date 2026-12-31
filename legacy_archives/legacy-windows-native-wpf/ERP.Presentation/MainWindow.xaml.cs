using System;
using System.Windows;
using ERP.Presentation.ViewModels;
using ERP.Presentation.Views;
using Microsoft.Extensions.DependencyInjection;
using Wpf.Ui.Controls;

namespace ERP.Presentation;

public partial class MainWindow : FluentWindow
{
    private readonly IServiceProvider _serviceProvider;
    private readonly MainViewModel _mainViewModel;

    public MainWindow(IServiceProvider serviceProvider, MainViewModel mainViewModel)
    {
        InitializeComponent();
        _serviceProvider = serviceProvider;
        _mainViewModel = mainViewModel;
        DataContext = _mainViewModel;

        // Default to Invoices View
        NavInvoices_Click(this, new RoutedEventArgs());
    }

    private void NavDashboard_Click(object sender, RoutedEventArgs e)
    {
        var vm = _serviceProvider.GetRequiredService<DashboardViewModel>();
        _mainViewModel.NavigateTo(new DashboardView { DataContext = vm }, "Dashboard");
    }

    private void NavEquipment_Click(object sender, RoutedEventArgs e)
    {
        var vm = _serviceProvider.GetRequiredService<EquipmentViewModel>();
        _mainViewModel.NavigateTo(new EquipmentView { DataContext = vm }, "Fleet Yard Stock");
    }

    private void NavInvoices_Click(object sender, RoutedEventArgs e)
    {
        var vm = _serviceProvider.GetRequiredService<InvoicesViewModel>();
        _mainViewModel.NavigateTo(new InvoicesView { DataContext = vm }, "Unified Invoices & Gate Pass");
    }

    private void NavParties_Click(object sender, RoutedEventArgs e)
    {
        var vm = _serviceProvider.GetRequiredService<PartiesViewModel>();
        _mainViewModel.NavigateTo(new PartiesView { DataContext = vm }, "Parties & Sites");
    }

    private void NavSettings_Click(object sender, RoutedEventArgs e)
    {
        var vm = _serviceProvider.GetRequiredService<SettingsViewModel>();
        _mainViewModel.NavigateTo(new SettingsView { DataContext = vm }, "Settings & Taxes");
    }
}
