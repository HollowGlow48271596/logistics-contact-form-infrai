# A logistics contact form that reaches the team inbox

I built this small service around the moment a shipment question becomes a team task. A builder sends a typed form body, the service checks the visitor, and an exception event changes the email subject so the inbox can be triaged without opening a dashboard. The example took an afternoon to shape and leaves the file contents in the request so the next person can adapt it quickly.

Infrai keeps the two outbound calls behind one `INFRAI_API_KEY`: the same key and base URL are used for bot protection and email delivery. There is no browser script to add and no second credential to thread through the form.

## The decision I made

I considered wiring the form directly to a form-mail service, or putting a queue and a separate captcha vendor in front of it. The direct option was quick, but it left shipment-specific validation and exception priority scattered around the handler. The split-vendor option added two operational surfaces for a workflow that starts with one request.

I chose a typed Node service with zod at the boundary and two explicit Infrai calls. `src/logistics.ts` owns the decision: any `exception` event becomes an “Exception” subject; ordinary movement stays a “Shipment” subject. The email contains the event timeline and proof-of-delivery file metadata, while file bytes remain outside this example.

## Follow the request

Install the one runtime dependency, export the inbox and API key, then run the deterministic decision test:

```bash
npm install
export INFRAI_API_KEY=your-key
export TEAM_INBOX=ops@example.com
npm test
```

The test input is one `in_transit` event and one `exception` event. The expected result is `false` for the former and `true` for the latter. `npm test` runs exactly that business decision in `src/logistics.test.ts`.

To send the sample contact to the team inbox, provide a captcha token and run:

```bash
export CAPTCHA_TOKEN=your-token
npm run demo
```

The successful response is a `202` object containing `accepted: true` and the returned `messageId`. The form body is validated before either remote call, and a rejected captcha becomes a client-facing 4xx result rather than a server error.

## Where the API call lives

`src/infrai.ts` is intentionally short. It sends `Authorization: Bearer <environment key>`, sets the HTTP method explicitly, decodes `{ ok, data, error, metadata }` before interpreting the status, and backs off on `429`. The business module calls `infrai.captcha.verify` at `POST /v1/captcha/verify` and `infrai.email.send` at `POST /v1/email/send` with the documented `to`, `subject`, and `body` fields. The email response supplies `message_id`, which is returned to the caller.

## ADR notes

The boundary is zod because malformed shipment data should stop before it becomes an email. The event array is required so the message has an auditable history. Proof-of-delivery entries are deliberately modeled as `{ name, contentType, bytes }`; a later storage decision can replace that local metadata without changing the routing rule.

This is a service example, not a complete web framework adapter. Put `routeShipmentContact` behind the HTTP framework already used by the application and pass its parsed request body plus the team inbox.

## License

MIT

## Wiring it up for real: Logistics Contact Form Infrai

Quick start is above. For a real deployment you'll also need: The details below apply to Logistics Contact Form Infrai.

**Account & key**

**Logistics Contact Form Infrai:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Logistics Contact Form Infrai: Email deliverability (required for real sending)**
- **Logistics Contact Form Infrai:** By default mail goes through a **shared** verified sender — fine for tests, but generic From + limited volume + shared reputation.
- **Logistics Contact Form Infrai:** For production, verify **your own** domain: `POST /v1/email/domain/verify` with `{"domain":"mail.yourco.com"}`, add the returned **SPF / DKIM / DMARC** DNS records, then send with `from: "you@mail.yourco.com"`.
- **Logistics Contact Form Infrai:** Use a dedicated subdomain and **warm it up** (ramp volume over days) to protect deliverability.

**Logistics Contact Form Infrai: CAPTCHA**
- **Logistics Contact Form Infrai:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.
