import { routeShipmentContact } from "./logistics.ts";

const teamInbox = process.env.TEAM_INBOX;
if (!teamInbox) throw new Error("TEAM_INBOX is required");
const widgetRecordId = process.env.WIDGET_RECORD_ID;
if (!widgetRecordId) throw new Error("WIDGET_RECORD_ID is required");

const result = await routeShipmentContact({
  name: "Mina Chen",
  email: "mina@example.com",
  shipmentId: "SHP-2048",
  details: "The parcel arrived with a torn outer carton.",
  widgetRecordId,
  captchaToken: process.env.CAPTCHA_TOKEN ?? "demo-token",
  events: [{ occurredAt: "2026-10-24T09:30:00Z", status: "exception", location: "Shenzhen" }],
  proofOfDelivery: [{ name: "pod.jpg", contentType: "image/jpeg", bytes: 184320 }]
}, teamInbox);

console.log(JSON.stringify(result, null, 2));
