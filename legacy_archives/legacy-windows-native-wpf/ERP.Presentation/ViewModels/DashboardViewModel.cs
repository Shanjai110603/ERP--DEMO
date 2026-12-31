using System;
using System.Collections.ObjectModel;
using System.Threading.Tasks;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using ERP.Application.Interfaces;
using LiveChartsCore;
using LiveChartsCore.SkiaSharpView;

namespace ERP.Presentation.ViewModels;

public partial class DashboardViewModel : ObservableObject
{
    private readonly IDashboardService _dashboardService;

    [ObservableProperty]
    private decimal _totalReceivables;

    [ObservableProperty]
    private decimal _totalMonthlyRevenue;

    [ObservableProperty]
    private int _activeRentalsCount;

    [ObservableProperty]
    private int _overdueInvoicesCount;

    [ObservableProperty]
    private int _totalFleetItems;

    [ObservableProperty]
    private int _availableYardItems;

    [ObservableProperty]
    private int _outOnRentItems;

    [ObservableProperty]
    private int _underRepairItems;

    [ObservableProperty]
    private bool _isLoading = true;

    public ObservableCollection<ISeries> CashFlowSeries { get; set; } = new();
    public ObservableCollection<Axis> XAxes { get; set; } = new();

    public ObservableCollection<TopEquipmentDto> TopEquipments { get; } = new();

    public DashboardViewModel(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
        _ = LoadDataAsync();
    }

    [RelayCommand]
    public async Task LoadDataAsync()
    {
        IsLoading = true;
        try
        {
            var summary = await _dashboardService.GetSummaryAsync();
            TotalReceivables = summary.TotalReceivables;
            TotalMonthlyRevenue = summary.TotalMonthlyRevenue;
            ActiveRentalsCount = summary.ActiveRentalsCount;
            OverdueInvoicesCount = summary.OverdueInvoicesCount;
            TotalFleetItems = summary.TotalFleetItems;
            AvailableYardItems = summary.AvailableYardItems;
            OutOnRentItems = summary.OutOnRentItems;
            UnderRepairItems = summary.UnderRepairItems;

            TopEquipments.Clear();
            foreach (var e in summary.TopEquipments)
            {
                TopEquipments.Add(e);
            }

            // Setup chart
            CashFlowSeries.Clear();
            var inflows = new double[summary.CashFlowTrends.Count];
            var outflows = new double[summary.CashFlowTrends.Count];
            var labels = new string[summary.CashFlowTrends.Count];

            for (int i = 0; i < summary.CashFlowTrends.Count; i++)
            {
                inflows[i] = (double)summary.CashFlowTrends[i].Inflow;
                outflows[i] = (double)summary.CashFlowTrends[i].Outflow;
                labels[i] = summary.CashFlowTrends[i].Month;
            }

            CashFlowSeries.Add(new ColumnSeries<double>
            {
                Name = "Inflow (₹)",
                Values = inflows,
                Fill = new LiveChartsCore.SkiaSharpView.Painting.SolidColorPaint(SkiaSharp.SKColor.Parse("#22C55E"))
            });

            CashFlowSeries.Add(new ColumnSeries<double>
            {
                Name = "Outflow (₹)",
                Values = outflows,
                Fill = new LiveChartsCore.SkiaSharpView.Painting.SolidColorPaint(SkiaSharp.SKColor.Parse("#94A3B8"))
            });

            XAxes.Clear();
            XAxes.Add(new Axis
            {
                Labels = labels,
                LabelsRotation = 0
            });
        }
        catch { }
        finally
        {
            IsLoading = false;
        }
    }
}
