using System.Threading.Tasks;
using ERP.Domain.Entities;

namespace ERP.Application.Interfaces;

public interface ICompanySettingsCache
{
    CompanySettings Current { get; }
    Task RefreshAsync();

    bool IsGstEnabled => Current.EnableGst;
    bool IsIgstEnabled => Current.EnableIgst;
    bool IsTransportFeeEnabled => Current.EnableTransportFee;
    bool IsHamaliFeeEnabled => Current.EnableHamaliFee;
    bool IsDamageFeeEnabled => Current.EnableDamageFee;
    bool IsShortageFeeEnabled => Current.EnableShortageFee;
    bool IsCautionDepositEnabled => Current.EnableCautionDeposit;
    bool IsRoundOffEnabled => Current.EnableRoundOff;
    bool IsRepairModuleEnabled => Current.EnableRepairModule;
    bool IsHsnCodeEnabled => Current.EnableHsnCode;
    bool IsQrCodeEnabled => Current.EnableQrCodeOnPrint;
    bool IsGatePassEnabled => Current.EnableGatePassOnInvoice;
}

public interface ICompanySettingsService
{
    Task<CompanySettings> GetSettingsAsync();
    Task<CompanySettings> UpdateSettingsAsync(CompanySettings settings);
}
