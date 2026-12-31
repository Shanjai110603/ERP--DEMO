using System;
using System.Threading.Tasks;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using ERP.Application.Interfaces;

namespace ERP.Presentation.ViewModels;

public partial class MainViewModel : ObservableObject
{
    private readonly IAuthService _authService;
    private readonly ICompanySettingsCache _settingsCache;

    [ObservableProperty]
    private object? _currentView;

    [ObservableProperty]
    private string _currentViewTitle = "Dashboard";

    [ObservableProperty]
    private string _currentUserDisplay = "Admin (SuperAdmin)";

    [ObservableProperty]
    private string _companyName = "ERP Demo Model";

    public MainViewModel(IAuthService authService, ICompanySettingsCache settingsCache)
    {
        _authService = authService;
        _settingsCache = settingsCache;

        if (_authService.CurrentUser != null)
        {
            CurrentUserDisplay = $"{_authService.CurrentUser.DisplayName} ({_authService.CurrentUser.Role})";
        }

        CompanyName = _settingsCache.Current.CompanyName;
    }

    public void NavigateTo(object viewModel, string title)
    {
        CurrentView = viewModel;
        CurrentViewTitle = title;
    }
}
