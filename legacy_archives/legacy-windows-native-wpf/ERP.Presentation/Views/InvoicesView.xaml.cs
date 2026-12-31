using System.Windows;
using System.Windows.Controls;
using ERP.Presentation.ViewModels;

namespace ERP.Presentation.Views;

public partial class InvoicesView : UserControl
{
    public InvoicesView()
    {
        InitializeComponent();
    }

    private void CloseCreateDialog_Click(object sender, RoutedEventArgs e)
    {
        if (DataContext is InvoicesViewModel vm)
        {
            vm.IsCreateDialogOpen = false;
        }
    }

    private void ClosePaymentDialog_Click(object sender, RoutedEventArgs e)
    {
        if (DataContext is InvoicesViewModel vm)
        {
            vm.IsPaymentDialogOpen = false;
        }
    }
}
