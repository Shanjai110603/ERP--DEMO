using System.Windows;
using System.Windows.Controls;
using ERP.Presentation.ViewModels;

namespace ERP.Presentation.Views;

public partial class EquipmentView : UserControl
{
    public EquipmentView()
    {
        InitializeComponent();
    }

    private void CloseCreateDialog_Click(object sender, RoutedEventArgs e)
    {
        if (DataContext is EquipmentViewModel vm)
        {
            vm.IsCreateDialogOpen = false;
        }
    }

    private void CloseAdjustDialog_Click(object sender, RoutedEventArgs e)
    {
        if (DataContext is EquipmentViewModel vm)
        {
            vm.IsAdjustDialogOpen = false;
        }
    }
}
