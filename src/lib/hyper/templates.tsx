import type { ReactElement } from "react";
import {
  Column,
  Divider,
  Document,
  PageBreak,
  PageFooter,
  PageNumber,
  Row,
  Span,
  Text,
} from "@hyper-elements/react";
import { PAGE_MODEL, chunk, rowsPerPage, toPx } from "../budget";
import type { LineItem, PageSpec } from "../types";

/**
 * The submitted artifact: one typed Hyper Elements <Document> that can be laid
 * out as a single overflowing page (`before`) or as a paginated document
 * (`after`, with a real PageBreak and a repeated page footer).
 *
 * Styles are written in px because Hyper Elements reads numbers as px; the
 * budget model is written in pt, so every dimension goes through toPx().
 */

export interface InvoiceData {
  header: { brand: string; invoiceNo: string };
  footer: { text: string };
  page: PageSpec;
  lineItems: LineItem[];
}

export interface InvoiceDocumentProps {
  invoice: InvoiceData;
  /** How many of the invoice's rows to print (8 / 12 / 14 in the studio). */
  lineCount: number;
  /** false → one page, whatever the height. true → PageBreak between page groups. */
  paginated: boolean;
}

const INK = "#1A211F";
const INK_SOFT = "#4F5B56";
const INK_FAINT = "#89938D";
const PAPER = "#FFFCF5";
const RULE = "#D8D2C4";
const VERMILION = "#C14A2B";
const GREEN = "#2E6A4F";

const FONT_STACK = "Geist, Helvetica, Arial, sans-serif";

const money = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function invoiceSubtotal(items: readonly LineItem[], lineCount: number): number {
  return items.slice(0, lineCount).reduce((sum, item) => sum + item.amountCents, 0);
}

function LineRow({ item, rowHeightPt }: { item: LineItem; rowHeightPt: number }) {
  return (
    <Row
      style={{
        height: toPx(rowHeightPt),
        padding: { top: toPx(26), bottom: toPx(6) },
        border: { bottom: { width: 1, style: "solid", color: RULE } },
        alignItems: "end",
      }}
    >
      <Column style={{ width: "62%" }}>
        <Text style={{ fontSize: 13, fontWeight: 600, color: INK }}>{item.label}</Text>
        <Text style={{ fontSize: 11, color: INK_FAINT, letterSpacing: 0.4 }}>
          {item.sku}
        </Text>
      </Column>
      <Column style={{ width: "14%", alignItems: "end" }}>
        <Text style={{ fontSize: 12, color: INK_SOFT }}>{item.qty}</Text>
      </Column>
      <Column style={{ width: "24%", alignItems: "end" }}>
        <Text style={{ fontSize: 13, color: INK }}>{money(item.amountCents)}</Text>
      </Column>
    </Row>
  );
}

function BrandBlock({ invoice }: { invoice: InvoiceData }) {
  return (
    <Column style={{ gap: toPx(6), padding: { bottom: toPx(12) } }}>
      <Row style={{ alignItems: "end" }}>
        <Column style={{ width: "64%" }}>
          <Text
            style={{
              fontSize: 10,
              letterSpacing: 2.4,
              fontWeight: 600,
              color: VERMILION,
            }}
          >
            {invoice.header.brand}
          </Text>
          <Text style={{ fontSize: 27, fontWeight: 600, color: INK }}>
            Invoice {invoice.header.invoiceNo}
          </Text>
        </Column>
        <Column style={{ width: "36%", alignItems: "end" }}>
          <Text style={{ fontSize: 10, letterSpacing: 1.2, color: INK_FAINT }}>
            ISSUED 20 NOV 2026
          </Text>
          <Text style={{ fontSize: 10, letterSpacing: 1.2, color: INK_FAINT }}>
            DUE 20 DEC 2026
          </Text>
        </Column>
      </Row>
      <Divider style={{ borderTop: { width: 2, style: "solid", color: INK } }} />
      <Row style={{ padding: { top: toPx(4) } }}>
        <Column style={{ width: "62%" }}>
          <Text style={{ fontSize: 9, letterSpacing: 1.4, color: INK_FAINT }}>DESCRIPTION</Text>
        </Column>
        <Column style={{ width: "14%" }}>
          <Text style={{ fontSize: 9, letterSpacing: 1.4, color: INK_FAINT }}>QTY</Text>
        </Column>
        <Column style={{ width: "24%", alignItems: "end" }}>
          <Text style={{ fontSize: 9, letterSpacing: 1.4, color: INK_FAINT }}>AMOUNT</Text>
        </Column>
      </Row>
    </Column>
  );
}

function ContinuedBlock({ pageNumber }: { pageNumber: number }) {
  return (
    <Row
      style={{
        height: toPx(PAGE_MODEL.runningHeadPt),
        alignItems: "end",
        padding: { bottom: toPx(8) },
      }}
    >
      <Column style={{ width: "70%" }}>
        <Text style={{ fontSize: 10, letterSpacing: 2, color: INK_FAINT }}>
          NORTH / SOUTH STUDIO · NS-2705 · CONTINUED
        </Text>
      </Column>
      <Column style={{ width: "30%", alignItems: "end" }}>
        <Text style={{ fontSize: 10, letterSpacing: 1.4, color: INK_FAINT }}>
          PAGE {pageNumber}
        </Text>
      </Column>
    </Row>
  );
}

function Totals({ invoice, lineCount, rowHeightPt }: { invoice: InvoiceData; lineCount: number; rowHeightPt: number }) {
  const subtotal = invoiceSubtotal(invoice.lineItems, lineCount);
  const tax = Math.round(subtotal * 0.0825);
  return (
    <Column style={{ gap: toPx(4), padding: { top: toPx(8) } }}>
      <Row style={{ height: toPx(rowHeightPt * 0.42), alignItems: "center" }}>
        <Column style={{ width: "70%" }}>
          <Text style={{ fontSize: 11, color: INK_SOFT }}>Subtotal</Text>
        </Column>
        <Column style={{ width: "30%", alignItems: "end" }}>
          <Text style={{ fontSize: 11, color: INK }}>{money(subtotal)}</Text>
        </Column>
      </Row>
      <Row style={{ height: toPx(rowHeightPt * 0.42), alignItems: "center" }}>
        <Column style={{ width: "70%" }}>
          <Text style={{ fontSize: 11, color: INK_SOFT }}>Sales tax (8.25%)</Text>
        </Column>
        <Column style={{ width: "30%", alignItems: "end" }}>
          <Text style={{ fontSize: 11, color: INK }}>{money(tax)}</Text>
        </Column>
      </Row>
      <Divider style={{ borderTop: { width: 1, style: "solid", color: RULE } }} />
      <Row style={{ alignItems: "center", padding: { top: toPx(4) } }}>
        <Column style={{ width: "70%" }}>
          <Text style={{ fontSize: 13, fontWeight: 600, letterSpacing: 1, color: INK }}>
            TOTAL DUE
          </Text>
        </Column>
        <Column style={{ width: "30%", alignItems: "end" }}>
          <Text style={{ fontSize: 17, fontWeight: 600, color: GREEN }}>
            {money(subtotal + tax)}
          </Text>
        </Column>
      </Row>
    </Column>
  );
}

export function InvoiceDocument({ invoice, lineCount, paginated }: InvoiceDocumentProps) {
  const rows = invoice.lineItems.slice(0, lineCount);
  const rowHeightPt = rows[0]?.rowHeightPt ?? 84;
  const perPage = rowsPerPage(invoice.page, rowHeightPt);
  const groups = paginated ? chunk(rows, perPage) : [rows];

  const children: ReactElement[] = [];
  groups.forEach((group, index) => {
    if (index > 0) {
      children.push(<PageBreak key={`pagebreak-${index}`} />);
      children.push(<ContinuedBlock key={`continued-${index}`} pageNumber={index + 1} />);
    } else {
      children.push(<BrandBlock key="brand" invoice={invoice} />);
    }

    group.forEach((item) => {
      children.push(
        <LineRow key={`row-${item.sku}`} item={item} rowHeightPt={rowHeightPt} />,
      );
    });

    const isLast = index === groups.length - 1;
    if (isLast) {
      children.push(
        <Totals
          key="totals"
          invoice={invoice}
          lineCount={lineCount}
          rowHeightPt={rowHeightPt}
        />,
      );
    }
  });

  return (
    <Document
      size="A4"
      margin={toPx(invoice.page.marginPt)}
      title={`Invoice ${invoice.header.invoiceNo}`}
      lang="en"
      style={{
        fontFamily: FONT_STACK,
        fontSize: 12,
        color: INK,
        backgroundColor: PAPER,
        gap: 0,
      }}
    >
      {children}
      <PageFooter style={{ padding: { top: toPx(6) } }}>
        <Row style={{ alignItems: "center" }}>
          <Column style={{ width: "72%" }}>
            <Text style={{ fontSize: 9, color: INK_FAINT }}>
              {invoice.footer.text}
            </Text>
          </Column>
          <Column style={{ width: "28%", alignItems: "end" }}>
            <Text style={{ fontSize: 9, color: INK_FAINT, letterSpacing: 1 }}>
              <Span>
                PAGE <PageNumber /> OF <PageNumber total />
              </Span>
            </Text>
          </Column>
        </Row>
      </PageFooter>
    </Document>
  );
}

/**
 * What `hyper-elements check src/lib/hyper/templates.tsx` validates: a small,
 * self-contained invoice with the same shape the app renders.
 */
const demoInvoice: InvoiceData = {
  header: { brand: "NORTH / SOUTH STUDIO", invoiceNo: "NS-0001" },
  footer: { text: "Payment due in 30 days · hello@northsouth.studio" },
  page: { format: "A4", widthPt: 595.28, heightPt: 841.89, marginPt: 40, safeBottomPt: 801.89 },
  lineItems: [
    { sku: "NS-118", label: "Studio chair, ash", qty: 2, amountCents: 148000, rowHeightPt: 84 },
    { sku: "NS-204", label: "Oak drafting table", qty: 1, amountCents: 219000, rowHeightPt: 84 },
    { sku: "NS-091", label: "Linen keyboard mat", qty: 4, amountCents: 31200, rowHeightPt: 84 },
  ],
};

export default function CheckInvoice() {
  return (
    <InvoiceDocument
      invoice={demoInvoice}
      lineCount={demoInvoice.lineItems.length}
      paginated={false}
    />
  );
}
