using System.Windows;
using System.Windows.Controls;
using ERP.Presentation.ViewModels;

namespace ERP.Presentation.Views;

public partial class PartiesView : UserControl
{
    public PartiesView()
    {
        InitializeComponent();
    }

    private void CloseCreateDialog_Click(object sender, RoutedEventArgs e)
    {
        if (DataContext is PartiesViewModel vm)
        {
            vm.IsCreateDialogOpen = false;
        }
    }
}
