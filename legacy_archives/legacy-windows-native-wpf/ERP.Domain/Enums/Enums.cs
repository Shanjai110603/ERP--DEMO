namespace ERP.Domain.Enums;

public enum UserRole
{
    SuperAdmin,
    Manager,
    Billing,
    Inventory,
    Viewer
}

public enum DocType
{
    TAX_INVOICE,
    BILL_OF_SUPPLY,
    ESTIMATE,
    DELIVERY_CHALLAN
}

public enum DispatchType
{
    OUTWARD,
    INWARD,
    SITE_TRANSFER
}

public enum TaxMode
{
    EXCLUSIVE,
    INCLUSIVE,
    EXEMPT
}

public enum PaymentStatus
{
    UNPAID,
    PARTIAL,
    PAID
}

public enum DispatchStatus
{
    PENDING,
    DISPATCHED,
    DELIVERED,
    RETURNED,
    COMPLETED
}

public enum StockMovementType
{
    OPENING,
    OUTWARD,
    INWARD_GOOD,
    INWARD_DAMAGED,
    INWARD_LOST,
    REPAIR_RESTORED,
    SCRAPPED,
    PURCHASE,
    AUDIT_ADJUST
}

public enum VoucherType
{
    RECEIPT,
    PAYMENT,
    CONTRA,
    EXPENSE
}

public enum PaymentMode
{
    CASH,
    UPI,
    NEFT_RTGS,
    CHEQUE,
    DEPOSIT_ADJUST
}

public enum AccountType
{
    ASSET,
    LIABILITY,
    EQUITY,
    INCOME,
    EXPENSE
}

public enum RepairStatus
{
    IN_BAY,
    REPAIRED,
    SCRAPPED
}

public enum QuotationStatus
{
    ACTIVE,
    CONVERTED,
    EXPIRED
}
