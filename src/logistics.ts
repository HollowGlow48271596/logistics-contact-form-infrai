import { z } from "zod";
import { InfraiError, infrai } from "./infrai.ts";

const eventSchema = z.object({
  occurredAt: z.string().min(1),
  status: z.enum(["picked_up", "in_transit", "delivered", "exception"]),
  location: z.string().min(1)
});

const proofSchema = z.object({
  name: z.string().min(1),
  contentType: z.string().min(1),
  bytes: z.number().int().positive()
});

export const shipmentContactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  shipmentId: z.string().min(1),
  details: z.string().min(1),
  widgetRecordId: z.string().min(1),
  captchaToken: z.string().min(1),
  events: z.array(eventSchema).min(1),
  proofOfDelivery: z.array(proofSchema).default([])
});

export type ShipmentContact = z.infer<typeof shipmentContactSchema>;

export function shouldEscalate(events: ShipmentContact["events"]): boolean {
  return events.some((event) => event.status === "exception");
}

function messageBody(input: ShipmentContact): string {
  const history = input.events.map((event) => `${event.occurredAt} | ${event.status} | ${event.location}`).join("\n");
  const files = input.proofOfDelivery.length === 0
    ? "None attached"
    : input.proofOfDelivery.map((file) => `${file.name} (${file.contentType}, ${file.bytes} bytes)`).join("\n");
  return [
    `Contact: ${input.name} <${input.email}>`,
    `Shipment: ${input.shipmentId}`,
    `Priority: ${shouldEscalate(input.events) ? "exception review" : "standard review"}`,
    `Details: ${input.details}`,
    "Shipment events:", history,
    "Proof-of-delivery files:", files
  ].join("\n");
}

export async function routeShipmentContact(raw: unknown, teamInbox: string) {
  const input = shipmentContactSchema.parse(raw);
  try {
    await infrai.captcha.verify({
      widget_record_id: input.widgetRecordId,
      token: input.captchaToken,
      action: "logistics_contact"
    });
  } catch (error) {
    if (error instanceof InfraiError && error.status >= 400 && error.status < 500) {
      return { status: error.status, body: { accepted: false, reason: "captcha_rejected" } };
    }
    throw error;
  }
  const delivery = await infrai.email.send({
    to: teamInbox,
    subject: `${shouldEscalate(input.events) ? "Exception" : "Shipment"} ${input.shipmentId} from ${input.name}`,
    body: messageBody(input)
  });
  return { status: 202, body: { accepted: true, messageId: delivery.message_id } };
}
