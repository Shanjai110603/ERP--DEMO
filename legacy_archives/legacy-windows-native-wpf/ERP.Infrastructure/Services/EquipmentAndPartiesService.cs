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

public class EquipmentService : IEquipmentService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public EquipmentService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<EquipmentItem>> GetAllAsync(string? search = null)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var q = db.EquipmentItems.Include(e => e.TaxGroup).Where(e => !e.IsArchived).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            q = q.Where(e => e.Name.ToLower().Contains(s) || e.Sku.ToLower().Contains(s));
        }

        return await q.OrderBy(e => e.Name).ToListAsync();
    }

    public async Task<EquipmentItem?> GetByIdAsync(string id)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.EquipmentItems.Include(e => e.TaxGroup).FirstOrDefaultAsync(e => e.Id == id);
    }

    public async Task<EquipmentItem> CreateAsync(EquipmentItem item)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        item.YardAvailable = item.TotalOwned;
        db.EquipmentItems.Add(item);

        // Record stock ledger opening balance if TotalOwned > 0
        if (item.TotalOwned > 0)
        {
            db.StockLedger.Add(new StockLedger
            {
                ItemId = item.Id,
                MovementType = StockMovementType.OPENING,
                DeltaQty = item.TotalOwned,
                YardBalanceAfter = item.TotalOwned,
                Notes = "Opening Fleet Inventory"
            });
        }

        await db.SaveChangesAsync();
        return item;
    }

    public async Task<EquipmentItem> UpdateAsync(EquipmentItem item)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        db.EquipmentItems.Update(item);
        await db.SaveChangesAsync();
        return item;
    }

    public async Task<bool> DeleteAsync(string id)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var item = await db.EquipmentItems.FindAsync(id);
        if (item == null) return false;

        item.IsArchived = true;
        await db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> AdjustStockAsync(string itemId, int deltaQty, string reason, string? notes = null)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var item = await db.EquipmentItems.FindAsync(itemId);
        if (item == null) return false;

        item.TotalOwned += deltaQty;
        item.YardAvailable += deltaQty;

        db.StockLedger.Add(new StockLedger
        {
            ItemId = itemId,
            MovementType = StockMovementType.AUDIT_ADJUST,
            DeltaQty = deltaQty,
            YardBalanceAfter = item.YardAvailable,
            ReferenceNo = reason,
            Notes = notes
        });

        await db.SaveChangesAsync();
        return true;
    }
}

public class PartiesService : IPartiesService
{
    private readonly IDbContextFactory<ErpDbContext> _dbFactory;

    public PartiesService(IDbContextFactory<ErpDbContext> dbFactory)
    {
        _dbFactory = dbFactory;
    }

    public async Task<List<Party>> GetAllAsync(string? search = null)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        var q = db.Parties.Include(p => p.Sites).Where(p => !p.IsArchived).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            q = q.Where(p => p.Name.ToLower().Contains(s) || (p.ContactPerson != null && p.ContactPerson.ToLower().Contains(s)) || p.Phone.Contains(s));
        }

        return await q.OrderBy(p => p.Name).ToListAsync();
    }

    public async Task<Party?> GetByIdAsync(string id)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        return await db.Parties.Include(p => p.Sites).FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<Party> CreateAsync(Party party)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        db.Parties.Add(party);
        await db.SaveChangesAsync();
        return party;
    }

    public async Task<Party> UpdateAsync(Party party)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        db.Parties.Update(party);
        await db.SaveChangesAsync();
        return party;
    }

    public async Task<PartySite> AddSiteAsync(string partyId, PartySite site)
    {
        using var db = await _dbFactory.CreateDbContextAsync();
        site.PartyId = partyId;
        db.PartySites.Add(site);
        await db.SaveChangesAsync();
        return site;
    }
}
