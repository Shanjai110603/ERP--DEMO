using System;
using System.IO;
using System.Windows;
using ERP.Application.Interfaces;
using ERP.Infrastructure.Data;
using ERP.Infrastructure.Services;
using ERP.Presentation.Services;
using ERP.Presentation.ViewModels;
using ERP.Presentation.Views;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ERP.Presentation;

public partial class App : System.Windows.Application
{
    private IServiceProvider? _serviceProvider;
    private static readonly string LogFile = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "startup.log");

    private static void Log(string message)
    {
        try
        {
            File.AppendAllText(LogFile, $"[{DateTime.Now:HH:mm:ss.fff}] {message}{Environment.NewLine}");
        }
        catch { }
    }

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        Log("App.OnStartup began");

        try
        {
            Log("Registering services...");
            var services = new ServiceCollection();

            services.AddDbContextFactory<ErpDbContext>();

            services.AddSingleton<CompanySettingsCache>();
            services.AddSingleton<ICompanySettingsCache>(sp => sp.GetRequiredService<CompanySettingsCache>());
            services.AddSingleton<ICompanySettingsService>(sp => sp.GetRequiredService<CompanySettingsCache>());

            services.AddSingleton<IAuthService, AuthService>();
            services.AddTransient<IEquipmentService, EquipmentService>();
            services.AddTransient<IPartiesService, PartiesService>();
            services.AddTransient<IUnifiedInvoiceService, UnifiedInvoiceService>();
            services.AddTransient<IQuotationsService, QuotationsService>();
            services.AddTransient<IVouchersService, VouchersService>();
            services.AddTransient<IRepairService, RepairService>();
            services.AddTransient<IDashboardService, DashboardService>();

            services.AddSingleton<PdfInvoiceService>();
            services.AddSingleton<ThermalPrintService>();

            services.AddSingleton<MainViewModel>();
            services.AddTransient<LoginViewModel>();
            services.AddTransient<DashboardViewModel>();
            services.AddTransient<InvoicesViewModel>();
            services.AddTransient<EquipmentViewModel>();
            services.AddTransient<PartiesViewModel>();
            services.AddTransient<SettingsViewModel>();

            services.AddSingleton<MainWindow>();
            services.AddTransient<LoginWindow>();

            _serviceProvider = services.BuildServiceProvider();
            Log("Services registered successfully.");

            Log("Initializing Database...");
            var dbFactory = _serviceProvider.GetRequiredService<IDbContextFactory<ErpDbContext>>();
            using (var db = dbFactory.CreateDbContext())
            {
                DbInitializer.Initialize(db);
            }
            Log("Database initialized successfully.");

            Log("Resolving MainWindow...");
            var mainWindow = _serviceProvider.GetRequiredService<MainWindow>();
            MainWindow = mainWindow;
            Log("Showing MainWindow...");
            mainWindow.Show();
            Log("MainWindow.Show() completed!");
        }
        catch (Exception ex)
        {
            Log($"EXCEPTION: {ex.GetType().FullName} - {ex.Message}{Environment.NewLine}{ex.StackTrace}");
            if (ex.InnerException != null)
            {
                Log($"INNER EXCEPTION: {ex.InnerException.GetType().FullName} - {ex.InnerException.Message}{Environment.NewLine}{ex.InnerException.StackTrace}");
            }
            MessageBox.Show($"Startup Error:\n\n{ex.Message}", "ERP Startup Error", MessageBoxButton.OK, MessageBoxImage.Error);
            Shutdown();
        }
    }
}
