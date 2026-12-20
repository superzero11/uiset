import { Dynamic } from "@solidjs/web"
import { For, Show } from "solid-js"
import { addressLines } from "../../../registry/uiset/ui/address/address"
import { iban } from "../../../registry/uiset/ui/input-mask/masks"
import { moneyFormat, orderTotals } from "../../../registry/uiset/ui/payments/order"
import { invoiceDate, invoiceStatus, invoiceTotals, type Invoice, type InvoiceParty } from "../../../registry/uiset/ui/templates/invoice-model"
import { sampleInvoice } from "../../../registry/uiset/ui/templates/invoice-sample"
import { Badge } from "../badge"
import { Button } from "../button"
import { CopyButton } from "../copy-button"
import { DescriptionList } from "../description-list"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "../table"
import "../../../registry/uiset/ui/templates/templates.css"

// The invoice template in Solid, as React's (registry/uiset/ui/templates/invoice.tsx): the same
// model (invoice-model.ts, sums and status) and sample. It prints clean: the actions and copy
// buttons stay off paper.

type InvoiceTemplateProps = {
  invoice?: Invoice
  /** Dates, money and country names in this language. */
  locale?: string
  /** Today, for "Due in 19 days" and "Overdue by 3 days". */
  now?: Date
  /** Where "Pay by card" goes, like your payment page. Without it, there's no such link. */
  payHref?: string
  /** Prints the invoice; the browser's print by default. */
  onPrint?: () => void
  /** The page's own element; pass "div" inside a page that already has a <main>. */
  contentElement?: "main" | "div"
}

function Party(props: { id: string; title: string; party: InvoiceParty; locale?: string }) {
  return (
    <section class="invoice-party" aria-labelledby={props.id}>
      <h2 id={props.id} class="invoice-section-title">
        {props.title}
      </h2>
      <address>
        <For each={addressLines(props.party.address, { locale: props.locale })} keyed={false}>
          {(line) => <span>{line()}</span>}
        </For>
      </address>
      <Show when={props.party.email}>{(email) => <a href={`mailto:${email()}`}>{email()}</a>}</Show>
      <Show when={props.party.taxId}>{(taxId) => <p class="invoice-muted">{taxId()}</p>}</Show>
    </section>
  )
}

function InvoiceTemplate(props: InvoiceTemplateProps) {
  const locale = () => props.locale ?? "en-IE"
  const now = () => props.now ?? new Date()
  const invoice = () => props.invoice ?? sampleInvoice(now())
  const money = () => moneyFormat(invoice().currency, locale())
  const totals = () => invoiceTotals(invoice(), locale())
  const status = () => invoiceStatus(invoice(), now(), locale())
  const lineAmount = (line: Invoice["lines"][number]) => orderTotals([line], { decimals: money().decimals }).subtotal
  const ibanMask = iban()
  const open = () => !invoice().paidOn
  const percent = (rate: number) => new Intl.NumberFormat(locale(), { style: "percent", maximumFractionDigits: 2 }).format(rate)

  return (
    <Dynamic component={props.contentElement ?? "main"} class="invoice">
      <header class="invoice-head">
        <div class="invoice-heading">
          <p class="invoice-seller">{invoice().from.address.name}</p>
          <h1 class="invoice-title">Invoice {invoice().number}</h1>
          <Badge tone={status().tone}>{status().text}</Badge>
        </div>
        <div class="invoice-actions">
          <Show when={open() && props.payHref}>
            {(href) => (
              <a href={href()} class="invoice-pay-link" data-slot="button" data-variant="solid">
                Pay {money().format(totals().total)} by card
              </a>
            )}
          </Show>
          <Button variant="outline" aria-label={`Print invoice ${invoice().number}`} onClick={() => (props.onPrint ?? (() => window.print()))()}>
            Print
          </Button>
        </div>
      </header>

      <DescriptionList
        items={[
          { term: "Issued", details: invoiceDate(invoice().issued, locale()) },
          { term: "Due", details: invoiceDate(invoice().due, locale()) },
          { term: open() ? "Amount due" : "Amount paid", details: <strong>{money().format(totals().total)}</strong> },
        ]}
      />

      <div class="invoice-parties">
        <Party id="invoice-from" title="From" party={invoice().from} locale={locale()} />
        <Party id="invoice-to" title="Bill to" party={invoice().to} locale={locale()} />
      </div>

      <Table label="Items" stack class="invoice-lines">
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead align="end">Quantity</TableHead>
            <TableHead align="end">Unit price</TableHead>
            <TableHead align="end">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={invoice().lines} keyed={(line) => line.id}>
            {(line) => (
              <TableRow>
                <TableCell>
                  <span class="invoice-item">{line().name}</span>
                  <Show when={line().detail}>{(detail) => <span class="invoice-muted">{detail()}</span>}</Show>
                </TableCell>
                <TableCell align="end">{line().quantity}</TableCell>
                <TableCell align="end">{money().format(line().price)}</TableCell>
                <TableCell align="end">{money().format(lineAmount(line()))}</TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableHead scope="row" colspan={3}>
              Subtotal
            </TableHead>
            <TableCell align="end">{money().format(totals().subtotal)}</TableCell>
          </TableRow>
          <Show when={invoice().discount && totals().discount > 0}>
            <TableRow>
              <TableHead scope="row" colspan={3}>
                Discount ({invoice().discount!.code})
              </TableHead>
              <TableCell align="end">−{money().format(totals().discount)}</TableCell>
            </TableRow>
          </Show>
          <Show when={invoice().tax && totals().tax !== null}>
            <TableRow>
              <TableHead scope="row" colspan={3}>
                {invoice().tax!.label} ({percent(invoice().tax!.rate)})
              </TableHead>
              <TableCell align="end">{money().format(totals().tax!)}</TableCell>
            </TableRow>
          </Show>
          <TableRow class="invoice-total">
            <TableHead scope="row" colspan={3}>
              Total
            </TableHead>
            <TableCell align="end">{money().format(totals().total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <Show when={open() && invoice().bank}>
        {(bank) => (
          <section class="invoice-pay" aria-labelledby="invoice-pay-title">
            <h2 id="invoice-pay-title" class="invoice-section-title">
              How to pay
            </h2>
            <p class="invoice-muted">By bank transfer, with the invoice number as the reference.</p>
            <DescriptionList
              items={[
                { term: "Account holder", details: bank().holder },
                {
                  term: "IBAN",
                  details: (
                    <span class="invoice-copy">
                      <span translate="no">{ibanMask.format(ibanMask.keep(bank().iban))}</span>
                      <CopyButton value={ibanMask.keep(bank().iban)} aria-label="Copy the IBAN" />
                    </span>
                  ),
                },
                ...(bank().bic ? [{ term: "BIC", details: <span translate="no">{bank().bic}</span> }] : []),
                {
                  term: "Reference",
                  details: (
                    <span class="invoice-copy">
                      <span translate="no">{invoice().number}</span>
                      <CopyButton value={invoice().number} aria-label="Copy the reference" />
                    </span>
                  ),
                },
              ]}
            />
          </section>
        )}
      </Show>

      <Show when={invoice().notes}>
        {(notes) => (
          <section class="invoice-notes" aria-labelledby="invoice-notes-title">
            <h2 id="invoice-notes-title" class="invoice-section-title">
              Notes
            </h2>
            <p>{notes()}</p>
          </section>
        )}
      </Show>
    </Dynamic>
  )
}

export { InvoiceTemplate }
export { invoiceDate, invoiceStatus, invoiceTotals } from "../../../registry/uiset/ui/templates/invoice-model"
export type { Invoice, InvoiceParty, InvoiceStatus } from "../../../registry/uiset/ui/templates/invoice-model"
export type { InvoiceTemplateProps }
