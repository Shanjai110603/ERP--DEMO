using System.Windows;
using ERP.Presentation.ViewModels;
using Wpf.Ui.Controls;

namespace ERP.Presentation.Views;

public partial class LoginWindow : FluentWindow
{
    public LoginWindow(LoginViewModel viewModel)
    {
        InitializeComponent();
        DataContext = viewModel;
        viewModel.LoginSucceeded += OnLoginSucceeded;

        Loaded += (s, e) =>
        {
            if (!string.IsNullOrEmpty(viewModel.Password))
            {
                UserPasswordBox.Password = viewModel.Password;
            }
        };
    }

    private void OnLoginSucceeded()
    {
        DialogResult = true;
        Close();
    }

    private void UserPasswordBox_PasswordChanged(object sender, RoutedEventArgs e)
    {
        if (DataContext is LoginViewModel vm && sender is Wpf.Ui.Controls.PasswordBox pb)
        {
            vm.Password = pb.Password;
        }
    }
}
