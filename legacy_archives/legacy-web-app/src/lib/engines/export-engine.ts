import { Invoice, InvoiceLine, Party, PartySite, CompanySettings } from '@prisma/client';

export type InvoiceWithDetails = Invoice & {
  lines: InvoiceLine[];
  party: Party;
  site?: PartySite | null;
};

/**
 * Generate Tally Prime compatible XML for Sales Voucher
 */
export function generateTallyPrimeSalesXML(
  invoice: InvoiceWithDetails,
  company: CompanySettings
): string {
  const invDate = new Date(invoice.createdAt);
  const tallyDate = `${invDate.getFullYear()}${String(invDate.getMonth() + 1).padStart(2, '0')}${String(invDate.getDate()).padStart(2, '0')}`;

  const linesXml = invoice.lines
    .map(
      (line) => `
      <ALLINVENTORYENTRIES.LIST>
        <STOCKITEMNAME>${escapeXml(line.description)}</STOCKITEMNAME>
        <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
        <RATE>${line.rate}</RATE>
        <AMOUNT>-${line.taxableAmount}</AMOUNT>
        <ACTUALQTY>${line.qty} Nos</ACTUALQTY>
        <BILLEDQTY>${line.qty} Nos</BILLEDQTY>
        <BATCHALLOCATIONS.LIST>
          <GODOWNNAME>Main Yard</GODOWNNAME>
          <BATCHNAME>Primary</BATCHNAME>
          <AMOUNT>-${line.taxableAmount}</AMOUNT>
          <ACTUALQTY>${line.qty} Nos</ACTUALQTY>
          <BILLEDQTY>${line.qty} Nos</BILLEDQTY>
        </BATCHALLOCATIONS.LIST>
      </ALLINVENTORYENTRIES.LIST>`
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(company.companyName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>${tallyDate}</DATE>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${invoice.invoiceNo}</VOUCHERNUMBER>
            <REFERENCE>${invoice.invoiceNo}</REFERENCE>
            <PARTYLEDGERNAME>${escapeXml(invoice.party.name)}</PARTYLEDGERNAME>
            <PERSISTEDVIEW>Invoice View</PERSISTEDVIEW>
            <BASICBUYERNAME>${escapeXml(invoice.party.name)}</BASICBUYERNAME>
            <BASICBUYERADDRESS.LIST>
              <BASICBUYERADDRESS>${escapeXml(invoice.party.address)}</BASICBUYERADDRESS>
            </BASICBUYERADDRESS.LIST>
            <PLACEOFSUPPLY>${invoice.isInterState ? 'Kerala' : 'Tamil Nadu'}</PLACEOFSUPPLY>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${escapeXml(invoice.party.name)}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-${invoice.grandTotal}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Rental Income - Scaffolding</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${invoice.subtotal}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            ${
              invoice.isInterState
                ? `<ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output IGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${invoice.totalIgst}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>`
                : `<ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output CGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${invoice.totalCgst}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output SGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${invoice.totalSgst}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>`
            }
            ${linesXml}
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}

/**
 * Generate GST E-Way Bill JSON (NIC schema)
 */
export function generateEWayBillJSON(
  invoice: InvoiceWithDetails,
  company: CompanySettings,
  vehicleNo: string = 'TN38BX4490'
) {
  const invDate = new Date(invoice.createdAt);
  const formattedDate = `${String(invDate.getDate()).padStart(2, '0')}/${String(invDate.getMonth() + 1).padStart(2, '0')}/${invDate.getFullYear()}`;

  return {
    Version: '1.0.0421',
    billLists: [
      {
        userGstin: company.gstin,
        supplyType: 'O', // Outward
        subSupplyType: '1', // Supply
        docType: 'INV',
        docNo: invoice.invoiceNo,
        docDate: formattedDate,
        fromGstin: company.gstin,
        fromTrdName: company.companyName,
        fromAddr1: company.address,
        fromPlace: company.city,
        fromPincode: 642001,
        fromStateCode: parseInt(company.stateCode, 10),
        actualFromStateCode: parseInt(company.stateCode, 10),
        toGstin: invoice.party.gstin || 'URP',
        toTrdName: invoice.party.name,
        toAddr1: invoice.site?.address || invoice.party.address,
        toPlace: invoice.party.stateCode === '32' ? 'Palakkad' : 'Coimbatore',
        toPincode: 641012,
        toStateCode: parseInt(invoice.party.stateCode, 10),
        actualToStateCode: parseInt(invoice.party.stateCode, 10),
        totalValue: parseFloat(invoice.subtotal.toString()),
        cgstValue: parseFloat(invoice.totalCgst.toString()),
        sgstValue: parseFloat(invoice.totalSgst.toString()),
        igstValue: parseFloat(invoice.totalIgst.toString()),
        cessValue: 0,
        totInvValue: parseFloat(invoice.grandTotal.toString()),
        transMode: '1', // Road
        transDistance: '45',
        transporterName: 'Direct Yard Lorry',
        transporterId: '',
        transDocNo: invoice.invoiceNo,
        transDocDate: formattedDate,
        vehicleNo: vehicleNo.replace(/\s+/g, '').toUpperCase(),
        vehicleType: 'R',
        itemList: invoice.lines.map((l, index) => ({
          itemNo: index + 1,
          productName: l.description.substring(0, 50),
          productDesc: l.description,
          hsnCode: parseInt(l.hsnSacCode, 10) || 997312,
          quantity: parseFloat(l.qty.toString()),
          qtyUnit: 'NOS',
          taxableAmount: parseFloat(l.taxableAmount.toString()),
          sgstRate: invoice.isInterState ? 0 : parseFloat(l.appliedGstPct.toString()) / 2,
          cgstRate: invoice.isInterState ? 0 : parseFloat(l.appliedGstPct.toString()) / 2,
          igstRate: invoice.isInterState ? parseFloat(l.appliedGstPct.toString()) : 0,
          cessRate: 0,
        })),
      },
    ],
  };
}

/**
 * Generate official GST Portal Offline Tool compatible GSTR-1 JSON
 */
export function generateGstr1JSON(
  invoices: any[],
  company: any,
  periodMonthYear: string = '112026'
) {
  const b2bMap = new Map<string, any[]>();
  const b2csMap = new Map<string, { txval: number; camt: number; samt: number; iamt: number; rt: number }>();
  const hsnMap = new Map<string, { desc: string; qty: number; val: number; txval: number; camt: number; samt: number; iamt: number }>();

  for (const inv of invoices) {
    const isB2B = Boolean(inv.party?.gstin && inv.party.gstin.trim().length === 15);
    const pos = inv.isInterState ? (inv.party?.stateCode || '32') : (company.stateCode || '33');
    const invDate = new Date(inv.createdAt);
    const idt = `${String(invDate.getDate()).padStart(2, '0')}-${String(invDate.getMonth() + 1).padStart(2, '0')}-${invDate.getFullYear()}`;

    if (isB2B) {
      const ctin = inv.party.gstin.trim().toUpperCase();
      const existingInvs = b2bMap.get(ctin) || [];

      const itms = inv.lines.map((l: any, idx: number) => ({
        num: idx + 1,
        itm_det: {
          txval: parseFloat(Number(l.taxableAmount).toFixed(2)),
          rt: parseFloat(Number(l.appliedGstPct).toFixed(2)),
          iamt: inv.isInterState ? parseFloat(Number(l.igstAmount || 0).toFixed(2)) : 0,
          camt: inv.isInterState ? 0 : parseFloat(Number(l.cgstAmount || 0).toFixed(2)),
          samt: inv.isInterState ? 0 : parseFloat(Number(l.sgstAmount || 0).toFixed(2)),
          csamt: 0,
        },
      }));

      existingInvs.push({
        inum: inv.invoiceNo,
        idt,
        val: parseFloat(Number(inv.grandTotal).toFixed(2)),
        pos,
        rchrg: 'N',
        inv_typ: 'R',
        itms,
      });
      b2bMap.set(ctin, existingInvs);
    } else {
      // B2CS Unregistered
      for (const l of inv.lines) {
        const key = `${pos}_${l.appliedGstPct}`;
        const existing = b2csMap.get(key) || { txval: 0, camt: 0, samt: 0, iamt: 0, rt: l.appliedGstPct };
        existing.txval += Number(l.taxableAmount);
        if (inv.isInterState) {
          existing.iamt += Number(l.igstAmount || 0);
        } else {
          existing.camt += Number(l.cgstAmount || 0);
          existing.samt += Number(l.sgstAmount || 0);
        }
        b2csMap.set(key, existing);
      }
    }

    // HSN aggregation
    for (const l of inv.lines) {
      const hsn = l.hsnSacCode || '997312';
      const existing = hsnMap.get(hsn) || { desc: l.description, qty: 0, val: 0, txval: 0, camt: 0, samt: 0, iamt: 0 };
      existing.qty += Number(l.qty);
      existing.txval += Number(l.taxableAmount);
      existing.val += Number(l.lineTotal);
      if (inv.isInterState) {
        existing.iamt += Number(l.igstAmount || 0);
      } else {
        existing.camt += Number(l.cgstAmount || 0);
        existing.samt += Number(l.sgstAmount || 0);
      }
      hsnMap.set(hsn, existing);
    }
  }

  const b2b = Array.from(b2bMap.entries()).map(([ctin, invs]) => ({
    ctin,
    inv: invs,
  }));

  const b2cs = Array.from(b2csMap.entries()).map(([key, data]) => {
    const [pos] = key.split('_');
    return {
      sply_ty: pos === company.stateCode ? 'INTRA' : 'INTER',
      pos,
      typ: 'OE',
      txval: parseFloat(data.txval.toFixed(2)),
      rt: data.rt,
      iamt: parseFloat(data.iamt.toFixed(2)),
      camt: parseFloat(data.camt.toFixed(2)),
      samt: parseFloat(data.samt.toFixed(2)),
      csamt: 0,
    };
  });

  const hsnData = Array.from(hsnMap.entries()).map(([hsn_sc, data], idx) => ({
    num: idx + 1,
    hsn_sc,
    desc: data.desc.substring(0, 30),
    uqc: 'NOS',
    qty: data.qty,
    val: parseFloat(data.val.toFixed(2)),
    txval: parseFloat(data.txval.toFixed(2)),
    iamt: parseFloat(data.iamt.toFixed(2)),
    camt: parseFloat(data.camt.toFixed(2)),
    samt: parseFloat(data.samt.toFixed(2)),
    csamt: 0,
  }));

  return {
    gstin: company.gstin,
    fp: periodMonthYear,
    version: 'GST_OFFLINE_TOOL_V1.0',
    hash: 'hash',
    b2b,
    b2cs,
    hsn: { data: hsnData },
  };
}

/**
 * Generate official GST Portal Offline B2B CSV Export
 */
export function generateGstr1CSV(invoices: any[]): string {
  const headers = [
    'GSTIN/UIN of Recipient',
    'Receiver Name',
    'Invoice Number',
    'Invoice date',
    'Invoice Value',
    'Place Of Supply',
    'Reverse Charge',
    'Applicable % of Tax Rate',
    'Invoice Type',
    'E-Commerce GSTIN',
    'Rate',
    'Taxable Value',
    'Cess Amount',
  ];

  const rows: string[] = [headers.join(',')];

  for (const inv of invoices) {
    const isB2B = Boolean(inv.party?.gstin && inv.party.gstin.trim().length === 15);
    const ctin = isB2B ? `"${inv.party.gstin.trim().toUpperCase()}"` : '""';
    const receiver = `"${(inv.party?.name || '').replace(/"/g, '""')}"`;
    const inum = `"${inv.invoiceNo}"`;
    const invDate = new Date(inv.createdAt);
    const idt = `${String(invDate.getDate()).padStart(2, '0')}/${String(invDate.getMonth() + 1).padStart(2, '0')}/${invDate.getFullYear()}`;
    const val = Number(inv.grandTotal).toFixed(2);
    const pos = inv.isInterState ? `"${inv.party?.stateCode || '32'}"` : '"33"';

    for (const l of inv.lines) {
      const rate = Number(l.appliedGstPct).toFixed(2);
      const txval = Number(l.taxableAmount).toFixed(2);
      rows.push(
        [
          ctin,
          receiver,
          inum,
          idt,
          val,
          pos,
          '"N"',
          '""',
          '"Regular"',
          '""',
          rate,
          txval,
          '0.00',
        ].join(',')
      );
    }
  }

  return rows.join('\r\n');
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

