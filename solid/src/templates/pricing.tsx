import type { JSX } from "@solidjs/web"
import { createSignal, For, Show } from "solid-js"
import { sampleComparison, samplePlans, sampleQuestions, type Plan } from "../../../registry/uiset/ui/templates/pricing-sample"
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "../accordion"
import { Badge } from "../badge"
import { Button } from "../button"
import { ScrollBox } from "../scroll-area"
import { SegmentedControl, SegmentedControlItem } from "../segmented-control"
import { Icon } from "../shell/icons"
import "../../../registry/uiset/ui/templates/templates.css"

// The pricing template in Solid, as React's (registry/uiset/ui/templates/pricing.tsx): a
// monthly/yearly switch every price follows, plan cards with one recommended, a comparison table
// a screen reader can read, and questions in an accordion, from the same sample.

type Billing = "monthly" | "yearly"

function PricingTemplate(props: {
  plans?: Plan[]
  comparison?: typeof sampleComparison
  questions?: { q: string; a: JSX.Element }[]
  currency?: string
  locale?: string
  heading?: string
  lede?: JSX.Element
}) {
  const plans = () => props.plans ?? samplePlans
  const comparison = () => props.comparison ?? sampleComparison
  const questions = () => props.questions ?? sampleQuestions
  const [billing, setBilling] = createSignal<Billing>("yearly")
  const money = () => new Intl.NumberFormat(props.locale ?? "en-US", { style: "currency", currency: props.currency ?? "USD", maximumFractionDigits: 0 })
  const price = (plan: Plan) => (billing() === "monthly" ? plan.monthly : plan.yearly)
  // "Save n%" comes from the plans themselves: the best yearly saving on offer.
  const saving = () => Math.max(0, ...plans().map((p) => (p.monthly && p.yearly !== null ? Math.round((1 - p.yearly / p.monthly) * 100) : 0)))
  const lede = () => (props.lede === undefined ? "Every plan includes unlimited viewers and our full API." : props.lede)

  return (
    <div class="pricing">
      <header class="pricing-header">
        <h1 class="pricing-title">{props.heading ?? "Simple pricing that grows with you"}</h1>
        <Show when={lede()}>{(text) => <p class="pricing-lede">{text()}</p>}</Show>
        <SegmentedControl aria-label="Billing period" value={billing()} onValueChange={(value) => value && setBilling(value as Billing)}>
          <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
          <SegmentedControlItem value="yearly">
            Yearly
            <Show when={saving() > 0}>
              <span class="pricing-save">save {saving()}%</span>
            </Show>
          </SegmentedControlItem>
        </SegmentedControl>
      </header>

      <ul class="pricing-plans" aria-label="Plans">
        <For each={plans()} keyed={(plan) => plan.id}>
          {(plan) => (
            <li class="pricing-plan" data-recommended={plan().recommended ? "" : undefined}>
              <div class="pricing-plan-head">
                <h2 class="pricing-plan-name">{plan().name}</h2>
                <Show when={plan().recommended}>
                  <Badge tone="info">Most popular</Badge>
                </Show>
              </div>
              <p class="pricing-plan-description">{plan().description}</p>
              <p class="pricing-price">
                <Show
                  when={price(plan()) !== null}
                  fallback={
                    <>
                      <span class="pricing-amount">Custom</span>
                      <span class="pricing-per">priced for your team</span>
                    </>
                  }
                >
                  <span class="pricing-amount">{money().format(price(plan())!)}</span>
                  <span class="pricing-per">{price(plan()) === 0 ? "forever" : `per seat a month${billing() === "yearly" ? ", billed yearly" : ""}`}</span>
                </Show>
              </p>
              <Button
                render={(part: JSX.HTMLAttributes<HTMLAnchorElement>) => <a {...part} href={plan().href} />}
                variant={plan().recommended ? "solid" : "outline"}
                class="pricing-cta"
                aria-label={`${plan().cta}: ${plan().name}`}
              >
                {plan().cta}
              </Button>
              <ul class="pricing-features" aria-label={`${plan().name} includes`}>
                <For each={plan().features}>
                  {(feature) => (
                    <li>
                      <Icon name="check" />
                      {feature}
                    </li>
                  )}
                </For>
              </ul>
            </li>
          )}
        </For>
      </ul>

      <section class="pricing-compare" aria-labelledby="pricing-compare-title">
        <h2 id="pricing-compare-title" class="pricing-section-title">
          Compare plans
        </h2>
        <ScrollBox axis="x" data-frame="none" class="pricing-table-frame" viewport={{ class: "pricing-table-scroller", role: "region", "aria-labelledby": "pricing-compare-title" }}>
          <table class="pricing-table">
            <thead>
              <tr>
                <th scope="col">
                  <span class="uiset-visually-hidden">Feature</span>
                </th>
                <For each={plans()} keyed={(plan) => plan.id}>
                  {(plan) => <th scope="col">{plan().name}</th>}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={comparison()} keyed={(row) => row.feature}>
                {(row) => (
                  <tr>
                    <th scope="row">{row().feature}</th>
                    <For each={plans()} keyed={(plan) => plan.id}>
                      {(plan) => {
                        const value = () => row().values[plan().id]
                        return (
                          <td>
                            <Show
                              when={value() !== true}
                              fallback={
                                <>
                                  <Icon name="check" />
                                  <span class="uiset-visually-hidden">Included</span>
                                </>
                              }
                            >
                              <Show
                                when={value() !== false && value() !== undefined}
                                fallback={
                                  <span class="pricing-no">
                                    <span aria-hidden="true">–</span>
                                    <span class="uiset-visually-hidden">Not included</span>
                                  </span>
                                }
                              >
                                {value() as string}
                              </Show>
                            </Show>
                          </td>
                        )
                      }}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </ScrollBox>
      </section>

      <section class="pricing-faq" aria-labelledby="pricing-faq-title">
        <h2 id="pricing-faq-title" class="pricing-section-title">
          Questions
        </h2>
        <Accordion aria-label="Pricing questions">
          {/* A question's words are its value, so an agent opens it, and reads it back, by them. */}
          <For each={questions()} keyed={(item) => item.q}>
            {(item) => (
              <AccordionItem value={item().q}>
                <AccordionHeader>
                  <AccordionTrigger>{item().q}</AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>{item().a}</AccordionPanel>
              </AccordionItem>
            )}
          </For>
        </Accordion>
      </section>
    </div>
  )
}

export { PricingTemplate, samplePlans }
export type { Plan as PricingPlan }
