using System;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Interop;
using Microsoft.Web.WebView2.Core;

namespace ERPDemoModel;

public partial class MainWindow : Window
{
    private Process? _serverProcess;
    private bool _ownsServerProcess = false;
    private const string ServerUrl = "http://localhost:3000";
    private static readonly HttpClient HttpClient = new() { Timeout = TimeSpan.FromSeconds(2) };
    private static readonly string LogFile = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "desktop.log");

    // Win32 DWM API for Windows 11 Fluent Mica Backdrop and Rounded Corners
    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

    private const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
    private const int DWMWCP_ROUND = 2;

    private const int DWMWA_SYSTEMBACKDROP_TYPE = 38;
    private const int DWMSBT_MAINWINDOW = 2; // Mica
    private const int DWMSBT_TABBEDWINDOW = 4; // MicaAlt

    private static void Log(string message)
    {
        try
        {
            File.AppendAllText(LogFile, $"[{DateTime.Now:HH:mm:ss.fff}] {message}{Environment.NewLine}");
        }
        catch { }
    }

    public MainWindow()
    {
        InitializeComponent();
        SourceInitialized += MainWindow_SourceInitialized;
        Loaded += MainWindow_Loaded;
        Closing += MainWindow_Closing;
        StateChanged += MainWindow_StateChanged;
    }

    private void MainWindow_SourceInitialized(object? sender, EventArgs e)
    {
        try
        {
            var hwnd = new WindowInteropHelper(this).Handle;

            // Enable Windows 11 Native Rounded Corners
            int roundCorner = DWMWCP_ROUND;
            DwmSetWindowAttribute(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, ref roundCorner, sizeof(int));

            // Enable Windows 11 Native Mica Backdrop
            int micaBackdrop = DWMSBT_MAINWINDOW;
            DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, ref micaBackdrop, sizeof(int));

            Log("Applied Windows 11 DWM attributes (Mica + Round Corners).");
        }
        catch (Exception ex)
        {
            Log($"Could not apply DWM attributes: {ex.Message}");
        }
    }

    private void MainWindow_StateChanged(object? sender, EventArgs e)
    {
        // Update Maximize/Restore button icon
        if (WindowState == WindowState.Maximized)
        {
            // Restore icon (overlapping squares)
            var maxIcon = (System.Windows.Controls.TextBlock)BtnMaximize.Template.FindName("maxIcon", BtnMaximize);
            if (maxIcon != null) maxIcon.Text = "\u2750";
        }
        else
        {
            // Maximize icon (square)
            var maxIcon = (System.Windows.Controls.TextBlock)BtnMaximize.Template.FindName("maxIcon", BtnMaximize);
            if (maxIcon != null) maxIcon.Text = "\u25A1";
        }
    }

    private void BtnMinimize_Click(object sender, RoutedEventArgs e)
    {
        WindowState = WindowState.Minimized;
    }

    private void BtnMaximize_Click(object sender, RoutedEventArgs e)
    {
        WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;
    }

    private void BtnClose_Click(object sender, RoutedEventArgs e)
    {
        Close();
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        Log("MainWindow_Loaded began.");
        try
        {
            UpdateStatus("Verifying local offline services...");
            Log("Checking if server is running...");
            bool serverRunning = await IsServerRunningAsync();
            Log($"IsServerRunning: {serverRunning}");

            if (!serverRunning)
            {
                UpdateStatus("Launching local ERP core & SQLite database...");
                Log("Starting background server...");
                StartBackgroundServer();

                int attempts = 0;
                while (!serverRunning && attempts < 40)
                {
                    await Task.Delay(500);
                    attempts++;
                    serverRunning = await IsServerRunningAsync();
                    Log($"Attempt {attempts}: serverRunning = {serverRunning}");
                    UpdateStatus($"Starting local server... ({attempts * 500}ms)");
                }

                if (!serverRunning)
                {
                    Log("Server did not become ready after 40 attempts.");
                    MessageBox.Show("Could not start local ERP server. Please ensure port 3000 is available.", "Startup Notice", MessageBoxButton.OK, MessageBoxImage.Warning);
                }
            }

            UpdateStatus("Initializing native graphics engine...");
            Log("Initializing CoreWebView2...");

            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string userDataDir = Path.Combine(localAppData, "ERPDemoModel", "WebView2Data");
            Directory.CreateDirectory(userDataDir);

            Log($"UserDataDir: {userDataDir}");
            var env = await CoreWebView2Environment.CreateAsync(null, userDataDir);
            Log("CoreWebView2Environment created. Calling EnsureCoreWebView2Async...");
            await WebViewControl.EnsureCoreWebView2Async(env);
            Log("EnsureCoreWebView2Async completed.");

            WebViewControl.CoreWebView2.Settings.IsStatusBarEnabled = false;
            WebViewControl.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
            WebViewControl.CoreWebView2.Settings.IsZoomControlEnabled = true;

            WebViewControl.NavigationCompleted += (s, args) =>
            {
                Log($"NavigationCompleted. IsSuccess: {args.IsSuccess}, WebErrorStatus: {args.WebErrorStatus}");
                if (args.IsSuccess)
                {
                    SplashGrid.Visibility = Visibility.Collapsed;
                    WebViewControl.Visibility = Visibility.Visible;
                }
            };

            UpdateStatus("Loading ERP Demo Model...");
            Log($"Navigating to {ServerUrl}...");
            WebViewControl.CoreWebView2.Navigate(ServerUrl);
            Log("Navigate called.");
        }
        catch (Exception ex)
        {
            Log($"EXCEPTION in MainWindow_Loaded: {ex.GetType().FullName} - {ex.Message}\n{ex.StackTrace}");
            MessageBox.Show($"Startup Error: {ex.Message}\n\n{ex.StackTrace}", "ERP Startup Error", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void UpdateStatus(string message)
    {
        Dispatcher.Invoke(() =>
        {
            StatusText.Text = message;
        });
    }

    private static async Task<bool> IsServerRunningAsync()
    {
        try
        {
            var res = await HttpClient.GetAsync(ServerUrl);
            return res.IsSuccessStatusCode;
        }
        catch
        {
            return false;
        }
    }

    private void StartBackgroundServer()
    {
        try
        {
            string desktopDir = Environment.GetFolderPath(Environment.SpecialFolder.Desktop);
            string userProfile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);

            string erpPath = Path.Combine(userProfile, "OneDrive", "Desktop", "ERP");
            if (!Directory.Exists(erpPath))
            {
                erpPath = Path.Combine(desktopDir, "ERP");
            }
            if (!Directory.Exists(erpPath))
            {
                erpPath = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "..", "ERP"));
            }

            Log($"Resolved erpPath: {erpPath}, Exists: {Directory.Exists(erpPath)}");

            if (!Directory.Exists(erpPath))
            {
                Log("erpPath does not exist! Aborting StartBackgroundServer.");
                return;
            }

            string nextBin = Path.Combine(erpPath, "node_modules", "next", "dist", "bin", "next");
            string nodeExe = @"C:\Program Files\nodejs\node.exe";
            if (!File.Exists(nodeExe)) nodeExe = "node";

            var startInfo = new ProcessStartInfo
            {
                FileName = nodeExe,
                Arguments = $"\"{nextBin}\" start \"{erpPath}\" -p 3000",
                WorkingDirectory = erpPath,
                CreateNoWindow = true,
                UseShellExecute = false,
                WindowStyle = ProcessWindowStyle.Hidden
            };
            startInfo.EnvironmentVariables["NODE_ENV"] = "production";
            startInfo.EnvironmentVariables["PORT"] = "3000";

            _serverProcess = Process.Start(startInfo);
            _ownsServerProcess = true;
            Log($"Spawned direct node server process. PID: {_serverProcess?.Id}");
        }
        catch (Exception ex)
        {
            Log($"EXCEPTION in StartBackgroundServer: {ex.Message}");
        }
    }

    private void MainWindow_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        if (_ownsServerProcess && _serverProcess != null && !_serverProcess.HasExited)
        {
            try
            {
                var killPsi = new ProcessStartInfo
                {
                    FileName = "taskkill",
                    Arguments = $"/F /T /PID {_serverProcess.Id}",
                    CreateNoWindow = true,
                    UseShellExecute = false
                };
                Process.Start(killPsi)?.WaitForExit(1000);
            }
            catch { }
        }
    }
}
