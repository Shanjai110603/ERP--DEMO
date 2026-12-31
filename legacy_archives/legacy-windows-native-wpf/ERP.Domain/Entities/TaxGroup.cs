using System;
using System.Collections.Generic;

namespace ERP.Domain.Entities;

public class TaxGroup
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string HsnSacCode { get; set; } = "997312";
    public decimal DefaultGstRate { get; set; } = 18m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<EquipmentItem> Items { get; set; } = new();
}
