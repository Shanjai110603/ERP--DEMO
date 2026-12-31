using System;
using System.Collections.Generic;

namespace ERP.Domain.Entities;

public class EquipmentKit
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<EquipmentKitLine> Lines { get; set; } = new();
}

public class EquipmentKitLine
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string KitId { get; set; } = string.Empty;
    public EquipmentKit? Kit { get; set; }
    public string ItemId { get; set; } = string.Empty;
    public EquipmentItem? Item { get; set; }
    public int DefaultQty { get; set; } = 1;
}
