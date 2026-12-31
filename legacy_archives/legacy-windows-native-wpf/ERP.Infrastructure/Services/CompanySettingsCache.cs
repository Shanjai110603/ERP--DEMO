using System.Linq;
using System.Threading.Tasks;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Services;

public class CompanySettingsCache : ICompanySettingsCache, ICompanySettingsService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;
    private CompanySettings _current = new();

    public CompanySettings Current => _current;

    public CompanySettingsCache(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
        try
        {
            using var db = _dbFactory.CreateDbContext();
            var s = db.CompanySettings.FirstOrDefault();
            if (s != null)
            {
                _current = s;
            }
        }
        catch { }
    }

    public async Task RefreshAsync()
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var s = await db.CompanySettings.FirstOrDefaultAsync();
        if (s != null)
        {
            _current = s;
        }
    }

    public async Task<CompanySettings> GetSettingsAsync()
    {
        await RefreshAsync();
        return _current;
    }

    public async Task<CompanySettings> UpdateSettingsAsync(CompanySettings settings)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var existing = await db.CompanySettings.FirstOrDefaultAsync();
        if (existing == null)
        {
            db.CompanySettings.Add(settings);
        }
        else
        {
            existing.CompanyName = settings.CompanyName;
            existing.Tagline = settings.Tagline;
            existing.Address = settings.Address;
            existing.City = settings.City;
            existing.State = settings.State;
            existing.StateCode = settings.StateCode;
            existing.Gstin = settings.Gstin;
            existing.Pan = settings.Pan;
            existing.Phone = settings.Phone;
            existing.Email = settings.Email;
            existing.BankName = settings.BankName;
            existing.AccountNo = settings.AccountNo;
            existing.Ifsc = settings.Ifsc;
            existing.UpiId = settings.UpiId;
            existing.DcPrefix = settings.DcPrefix;
            existing.InvoicePrefix = settings.InvoicePrefix;
            existing.GraceHours = settings.GraceHours;
            existing.TermsAndConditions = settings.TermsAndConditions;
            existing.ThermalPrinterName = settings.ThermalPrinterName;

            // Toggles
            existing.EnableGst = settings.EnableGst;
            existing.EnableIgst = settings.EnableIgst;
            existing.EnableTransportFee = settings.EnableTransportFee;
            existing.EnableHamaliFee = settings.EnableHamaliFee;
            existing.EnableDamageFee = settings.EnableDamageFee;
            existing.EnableShortageFee = settings.EnableShortageFee;
            existing.EnableCautionDeposit = settings.EnableCautionDeposit;
            existing.EnableRoundOff = settings.EnableRoundOff;
            existing.EnableRepairModule = settings.EnableRepairModule;
            existing.EnableHsnCode = settings.EnableHsnCode;
            existing.EnableQrCodeOnPrint = settings.EnableQrCodeOnPrint;
            existing.EnableGatePassOnInvoice = settings.EnableGatePassOnInvoice;
        }

        await db.SaveChangesAsync();
        await RefreshAsync();
        return _current;
    }
}
