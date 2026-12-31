using System;
using ERP.Domain.Enums;

namespace ERP.Domain.Entities;

public class StockLedger
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string ItemId { get; set; } = string.Empty;
    public EquipmentItem? Item { get; set; }
    public string? PartyId { get; set; }
    public string? SiteId { get; set; }
    public StockMovementType MovementType { get; set; }
    public int DeltaQty { get; set; }
    public int YardBalanceAfter { get; set; }
    public string? ReferenceNo { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
