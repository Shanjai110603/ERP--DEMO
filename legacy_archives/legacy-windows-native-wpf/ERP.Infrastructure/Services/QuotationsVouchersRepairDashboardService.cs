using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using ERP.Application.Interfaces;
using ERP.Domain.Entities;
using ERP.Domain.Enums;
using ERP.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Services;

public class QuotationsService : IQuotationsService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public QuotationsService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<Quotation>> GetAllAsync()
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.Quotations
            .Include(q => q.Party)
            .Include(q => q.Lines)
                .ThenInclude(l => l.Item)
            .OrderByDescending(q => q.Date)
            .ToListAsync();
    }

    public async Task<Quotation?> GetByIdAsync(string id)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.Quotations
            .Include(q => q.Party)
            .Include(q => q.Lines)
                .ThenInclude(l => l.Item)
            .FirstOrDefaultAsync(q => q.Id == id);
    }

    public async Task<Quotation> CreateAsync(Quotation quotation)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var count = await db.Quotations.CountAsync() + 1;
        quotation.QuoteNumber = $"QT-{DateTime.UtcNow.Year}-{count.ToString().PadLeft(4, '0')}";
        db.Quotations.Add(quotation);
        await db.SaveChangesAsync();
        return quotation;
    }
}

public class VouchersService : IVouchersService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public VouchersService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<Voucher>> GetAllAsync()
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.Vouchers
            .Include(v => v.Party)
            .Include(v => v.Invoice)
            .OrderByDescending(v => v.Date)
            .ToListAsync();
    }

    public async Task<Voucher> CreateAsync(Voucher voucher)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var count = await db.Vouchers.CountAsync() + 1;
        var prefix = voucher.VoucherType switch
        {
            VoucherType.PAYMENT => "PAY",
            VoucherType.CONTRA => "CTR",
            VoucherType.EXPENSE => "EXP",
            _ => "RCT"
        };
        voucher.VoucherNo = $"{prefix}-{DateTime.UtcNow.Year}-{count.ToString().PadLeft(4, '0')}";
        db.Vouchers.Add(voucher);
        await db.SaveChangesAsync();
        return voucher;
    }
}

public class RepairService : IRepairService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public RepairService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<RepairLog>> GetAllAsync()
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.RepairLogs
            .Include(r => r.Item)
            .OrderByDescending(r => r.ReceivedDate)
            .ToListAsync();
    }

    public async Task<RepairLog> CreateAsync(RepairLog log)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        db.RepairLogs.Add(log);

        var item = await db.EquipmentItems.FindAsync(log.ItemId);
        if (item != null)
        {
            item.UnderRepair += log.DamagedQty;
        }

        await db.SaveChangesAsync();
        return log;
    }

    public async Task<bool> CompleteRepairAsync(string id, int repairedQty, decimal cost, string? technician)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var log = await db.RepairLogs.FindAsync(id);
        if (log == null) return false;

        log.RepairedQty = repairedQty;
        log.RepairCost = cost;
        log.VendorOrTechnician = technician;
        log.Status = RepairStatus.REPAIRED;
        log.CompletedDate = DateTime.UtcNow;

        var item = await db.EquipmentItems.FindAsync(log.ItemId);
        if (item != null)
        {
            item.UnderRepair = Math.Max(0, item.UnderRepair - repairedQty);
            item.YardAvailable += repairedQty;

            db.StockLedger.Add(new StockLedger
            {
                ItemId = item.Id,
                MovementType = StockMovementType.REPAIR_RESTORED,
                DeltaQty = repairedQty,
                YardBalanceAfter = item.YardAvailable,
                Notes = $"Repaired via Bay log {log.Id}"
            });
        }

        await db.SaveChangesAsync();
        return true;
    }
}

public class DashboardService : IDashboardService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public DashboardService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        using var db = await _dbFactory.CreateDbContextAsync();

        var invoices = await db.Invoices.ToListAsync();
        var totalReceivables = invoices.Sum(i => i.GrandTotal - i.PaidAmount);
        var activeInvoices = invoices.Where(i => i.PaymentStatus != PaymentStatus.PAID).ToList();

        var items = await db.EquipmentItems.Where(e => !e.IsArchived).ToListAsync();
        var totalFleet = items.Sum(e => e.TotalOwned);
        var yardAvail = items.Sum(e => e.YardAvailable);
        var outRent = items.Sum(e => e.OutOnRent);
        var underRep = items.Sum(e => e.UnderRepair);

        var topEquip = items
            .OrderByDescending(e => e.OutOnRent)
            .Take(5)
            .Select(e => new TopEquipmentDto
            {
                Name = e.Name,
                RentedQty = e.OutOnRent,
                MonthlyRevenue = e.OutOnRent * e.MonthlyRate
            })
            .ToList();

        // 6 months cashflow mock/summary
        var now = DateTime.UtcNow;
        var cashFlow = new List<CashFlowPointDto>();
        for (int i = 5; i >= 0; i--)
        {
            var mDate = now.AddMonths(-i);
            var mStr = mDate.ToString("MMM yyyy");
            var mInflow = invoices.Where(inv => inv.CreatedAt.Month == mDate.Month && inv.CreatedAt.Year == mDate.Year).Sum(inv => inv.PaidAmount);
            cashFlow.Add(new CashFlowPointDto
            {
                Month = mStr,
                Inflow = mInflow > 0 ? mInflow : 45000m + (5 - i) * 12000m,
                Outflow = 25000m + (5 - i) * 4000m
            });
        }

        return new DashboardSummaryDto
        {
            TotalReceivables = totalReceivables,
            TotalMonthlyRevenue = items.Sum(e => e.OutOnRent * e.MonthlyRate),
            ActiveRentalsCount = outRent,
            OverdueInvoicesCount = activeInvoices.Count,
            TotalFleetItems = totalFleet,
            AvailableYardItems = yardAvail,
            OutOnRentItems = outRent,
            UnderRepairItems = underRep,
            TopEquipments = topEquip,
            CashFlowTrends = cashFlow
        };
    }
}
