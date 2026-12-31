using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using ERP.Domain.Entities;

namespace ERP.Application.Interfaces;

public interface IEquipmentService
{
    Task<List<EquipmentItem>> GetAllAsync(string? search = null);
    Task<EquipmentItem?> GetByIdAsync(string id);
    Task<EquipmentItem> CreateAsync(EquipmentItem item);
    Task<EquipmentItem> UpdateAsync(EquipmentItem item);
    Task<bool> DeleteAsync(string id);
    Task<bool> AdjustStockAsync(string itemId, int deltaQty, string reason, string? notes = null);
}

public interface IPartiesService
{
    Task<List<Party>> GetAllAsync(string? search = null);
    Task<Party?> GetByIdAsync(string id);
    Task<Party> CreateAsync(Party party);
    Task<Party> UpdateAsync(Party party);
    Task<PartySite> AddSiteAsync(string partyId, PartySite site);
}

public interface IQuotationsService
{
    Task<List<Quotation>> GetAllAsync();
    Task<Quotation?> GetByIdAsync(string id);
    Task<Quotation> CreateAsync(Quotation quotation);
}

public interface IVouchersService
{
    Task<List<Voucher>> GetAllAsync();
    Task<Voucher> CreateAsync(Voucher voucher);
}

public interface IRepairService
{
    Task<List<RepairLog>> GetAllAsync();
    Task<RepairLog> CreateAsync(RepairLog log);
    Task<bool> CompleteRepairAsync(string id, int repairedQty, decimal cost, string? technician);
}

public class DashboardSummaryDto
{
    public decimal TotalReceivables { get; set; }
    public decimal TotalMonthlyRevenue { get; set; }
    public int ActiveRentalsCount { get; set; }
    public int OverdueInvoicesCount { get; set; }
    public int TotalFleetItems { get; set; }
    public int AvailableYardItems { get; set; }
    public int OutOnRentItems { get; set; }
    public int UnderRepairItems { get; set; }
    public List<TopEquipmentDto> TopEquipments { get; set; } = new();
    public List<CashFlowPointDto> CashFlowTrends { get; set; } = new();
}

public class TopEquipmentDto
{
    public string Name { get; set; } = string.Empty;
    public int RentedQty { get; set; }
    public decimal MonthlyRevenue { get; set; }
}

public class CashFlowPointDto
{
    public string Month { get; set; } = string.Empty;
    public decimal Inflow { get; set; }
    public decimal Outflow { get; set; }
}

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync();
}
