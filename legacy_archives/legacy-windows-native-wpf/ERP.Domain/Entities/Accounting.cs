using System;
using System.Collections.Generic;
using ERP.Domain.Enums;

namespace ERP.Domain.Entities;

public class Account
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AccountType Type { get; set; } = AccountType.ASSET;
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<JournalLine> JournalLines { get; set; } = new();
}

public class JournalEntry
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string EntryNumber { get; set; } = string.Empty;
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public string Narration { get; set; } = string.Empty;
    public string? ReferenceType { get; set; } // INVOICE | VOUCHER | CREDIT_NOTE | PURCHASE | REPAIR
    public string? ReferenceId { get; set; }
    public decimal TotalDebit { get; set; } = 0m;
    public decimal TotalCredit { get; set; } = 0m;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<JournalLine> Lines { get; set; } = new();
}

public class JournalLine
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string JournalEntryId { get; set; } = string.Empty;
    public JournalEntry? JournalEntry { get; set; }
    public string AccountId { get; set; } = string.Empty;
    public Account? Account { get; set; }
    public decimal Debit { get; set; } = 0m;
    public decimal Credit { get; set; } = 0m;
    public string? PartyId { get; set; }
}
