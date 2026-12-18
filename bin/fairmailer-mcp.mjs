#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";

const API_KEY = process.env.FAIRMAILER_API_KEY || process.env.EMAIL_KEY || "";
const API_ORIGIN = (
  process.env.FAIRMAILER_API ||
  process.env.EMAIL_API ||
  "https://fairmailer.com"
).replace(/\/$/, "");

// Hints for clients that ask the user before a tool runs (MCP tool annotations).
const READ = { readOnlyHint: true, openWorldHint: true };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const DESTROY = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };
const id = (what) => ({
  type: "object",
  required: ["id"],
  properties: { id: { type: "string", description: what } },
});

const TOOLS = [
  {
    name: "send_email",
    description:
      "Queue a transactional email via FairMailer. Supports onboarding@fairmailer.com (to your own account email without DNS), hosted template_id + variables, cc, bcc, tags, scheduled_at (up to 72h), and base64 attachments. Always pass idempotency_key (for example welcome-user-123): without it a random key is used and a retried call sends a second email.",
    inputSchema: {
      type: "object",
      required: ["from", "to"],
      properties: {
        from: { type: "string" },
        to: { oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }] },
        cc: { type: "array", items: { type: "string" } },
        bcc: { type: "array", items: { type: "string" } },
        subject: { type: "string" },
        text: { type: "string" },
        html: { type: "string" },
        template_id: { type: "string" },
        variables: { type: "object" },
        reply_to: { type: "string" },
        tags: { type: "object" },
        attachments: { type: "array" },
        scheduled_at: { type: "string" },
        idempotency_key: { type: "string" },
      },
    },
  },
  {
    name: "send_batch",
    description: "Queue 1-100 transactional emails in one request (POST /v1/emails/batch). Messages are queued in order; if one fails, earlier ones stay queued, so always pass idempotency_key and retry the identical batch.",
    inputSchema: {
      type: "object",
      required: ["messages"],
      properties: {
        messages: { type: "array", items: { type: "object" } },
        idempotency_key: { type: "string" },
      },
    },
  },
  {
    name: "list_emails",
    description: "List recent emails, optionally filtered by status, recipient (to), or tag (key:value).",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string" },
        to: { type: "string" },
        tag: { type: "string" },
        after: { type: "string" },
      },
    },
  },
  {
    name: "get_email_events",
    description: "Inspect one email and its full delivery timeline (including SMTP bounce diagnostics).",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: { id: { type: "string" } },
    },
  },
  {
    name: "list_templates",
    description: "List hosted email templates and their extracted {{variable}} placeholders.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_template",
    description: "Create a reusable hosted email template with {{variable}} placeholders.",
    inputSchema: {
      type: "object",
      required: ["name", "subject"],
      properties: {
        id: { type: "string" },
        name: { type: "string" },
        subject: { type: "string" },
        text: { type: "string" },
        html: { type: "string" },
      },
    },
  },
  {
    name: "list_domains",
    description: "List sender domains and their DNS verification status.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_usage",
    description: "Read current plan, monthly allowance, remaining emails, and period end.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "check_dns",
    description: "Check any domain's MX, SPF, DMARC and DNS provider with deliverability grade (no API key required).",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: { domain: { type: "string" } },
    },
  },
  {
    name: "get_template",
    description: "Read one hosted template, including its html, text and {{variables}}.",
    inputSchema: id("Template id"),
  },
  {
    name: "update_template",
    description: "Change a hosted template. Send only the fields to change (name, subject, html, text).",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string", description: "Template id" },
        name: { type: "string" },
        subject: { type: "string" },
        text: { type: "string" },
        html: { type: "string" },
      },
    },
  },
  {
    name: "delete_template",
    description: "Delete a hosted template. Emails that still send with its template_id will fail.",
    inputSchema: id("Template id"),
  },
  {
    name: "get_domain",
    description: "Read one sender domain with the DNS records to create and which of them already check out.",
    inputSchema: id("Domain id"),
  },
  {
    name: "add_domain",
    description: "Add a sender domain. Returns the DNS records (ownership TXT, DKIM CNAMEs, return path, DMARC) to create.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: { name: { type: "string", description: "For example yourdomain.com" } },
    },
  },
  {
    name: "verify_domain",
    description: "Check a domain's DNS now instead of waiting for the daily check. DNS changes can take up to 72 hours.",
    inputSchema: id("Domain id"),
  },
  {
    name: "delete_domain",
    description: "Destructive: stop sending from a domain and remove it. Confirm with the user first.",
    inputSchema: id("Domain id"),
  },
  {
    name: "list_webhooks",
    description: "List webhook endpoints and whether each is active and confirmed.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_webhook",
    description:
      "Add an HTTPS webhook endpoint (public host, port 443). The signing secret is returned once: tell the user to store it in a secret manager and never repeat it in chat, logs or code.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: { url: { type: "string", description: "HTTPS URL that answers 2xx" } },
    },
  },
  {
    name: "confirm_webhook",
    description: "Verify an endpoint. FairMailer sends an endpoint.verification event that must get a 2xx answer.",
    inputSchema: id("Webhook id"),
  },
  {
    name: "update_webhook",
    description: "Change an endpoint's URL. The new URL must be confirmed again before it receives events.",
    inputSchema: {
      type: "object",
      required: ["id", "url"],
      properties: { id: { type: "string", description: "Webhook id" }, url: { type: "string" } },
    },
  },
  {
    name: "delete_webhook",
    description: "Disable a webhook endpoint so it stops receiving events.",
    inputSchema: id("Webhook id"),
  },
  {
    name: "list_webhook_deliveries",
    description: "Delivery history of one endpoint: event, status, attempts and the endpoint's response.",
    inputSchema: id("Webhook id"),
  },
  {
    name: "replay_webhook_delivery",
    description: "Send a stored event to the endpoint again with the same webhook-id. The original email is never resent.",
    inputSchema: {
      type: "object",
      required: ["id", "delivery"],
      properties: {
        id: { type: "string", description: "Webhook id" },
        delivery: { type: "string", description: "Delivery id from list_webhook_deliveries" },
      },
    },
  },
  {
    name: "list_suppressions",
    description: "List recipients that will not receive email because they bounced, complained or were added manually.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "add_suppression",
    description: "Block an address from receiving email, for example when its owner opts out.",
    inputSchema: {
      type: "object",
      required: ["email"],
      properties: { email: { type: "string" }, reason: { type: "string", description: "Default: manual" } },
    },
  },
  {
    name: "remove_suppression",
    description:
      "Allow an address to receive email again. Only do this when the address owner asked or the entry was a mistake; never to force a send to an address that bounced or complained.",
    inputSchema: { type: "object", required: ["email"], properties: { email: { type: "string" } } },
  },
];

// Annotations for every tool, by name.
const HINTS = {
  list_emails: READ, get_email_events: READ, list_templates: READ, get_template: READ,
  list_domains: READ, get_domain: READ, get_usage: READ, check_dns: READ, list_webhooks: READ,
  list_webhook_deliveries: READ, list_suppressions: READ,
  delete_template: DESTROY, delete_domain: DESTROY, delete_webhook: DESTROY, remove_suppression: DESTROY,
};
for (const tool of TOOLS) tool.annotations = HINTS[tool.name] ?? WRITE;

async function api(method, path, body, idem, { requireAuth = true } = {}) {
  if (requireAuth && !API_KEY) throw new Error("Set FAIRMAILER_API_KEY environment variable");
  const headers = { "Content-Type": "application/json" };
  if (requireAuth) headers.Authorization = `Bearer ${API_KEY}`;
  if (idem) headers["Idempotency-Key"] = idem;
  const res = await fetch(`${API_ORIGIN}/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: { message: text.slice(0, 200) } };
  }
  if (!res.ok) {
    throw new Error(
      `${res.status} ${data?.error?.code || "error"}: ${data?.error?.message || "request failed"}`,
    );
  }
  return data;
}

// A required string argument, and the same made safe for a URL path.
const need = (args, key) => {
  const value = String(args?.[key] ?? "").trim();
  if (!value) throw new Error(`Missing required argument: ${key}`);
  return value;
};
const seg = (args, key) => encodeURIComponent(need(args, key));

async function callTool(name, args = {}) {
  switch (name) {
    case "send_email": {
      const { idempotency_key, ...payload } = args;
      return api("POST", "emails", payload, idempotency_key || randomUUID());
    }
    case "send_batch": {
      return api("POST", "emails/batch", args.messages, args.idempotency_key || randomUUID());
    }
    case "list_emails": {
      const qs = new URLSearchParams(
        Object.entries({
          status: args.status,
          to: args.to,
          tag: args.tag,
          after: args.after,
        }).filter(([, v]) => v),
      ).toString();
      return api("GET", "emails" + (qs ? `?${qs}` : ""));
    }
    case "get_email_events": {
      const id = seg(args, "id");
      const [email, events] = await Promise.all([
        api("GET", `emails/${id}`),
        api("GET", `emails/${id}/events`),
      ]);
      return { email, events: events.data };
    }
    case "list_templates":
      return api("GET", "templates");
    case "create_template":
      return api("POST", "templates", args);
    case "list_domains":
      return api("GET", "domains");
    case "get_usage":
      return api("GET", "usage");
    case "check_dns": {
      const domain = seg(args, "domain");
      return api("GET", `tools/dns-check?domain=${domain}`, undefined, undefined, {
        requireAuth: false,
      });
    }
    case "get_template":
      return api("GET", `templates/${seg(args, "id")}`);
    case "update_template": {
      const { id, ...changes } = args;
      return api("PATCH", `templates/${seg(args, "id")}`, changes);
    }
    case "delete_template":
      return api("DELETE", `templates/${seg(args, "id")}`);
    case "get_domain":
      return api("GET", `domains/${seg(args, "id")}`);
    case "add_domain":
      return api("POST", "domains", { name: need(args, "name") });
    case "verify_domain":
      return api("POST", `domains/${seg(args, "id")}/verify`);
    case "delete_domain":
      return api("DELETE", `domains/${seg(args, "id")}`);
    case "list_webhooks":
      return api("GET", "webhooks");
    case "create_webhook":
      return api("POST", "webhooks", { url: need(args, "url") });
    case "confirm_webhook":
      return api("POST", `webhooks/${seg(args, "id")}/confirm`);
    case "update_webhook":
      return api("PATCH", `webhooks/${seg(args, "id")}`, { url: need(args, "url") });
    case "delete_webhook":
      return api("DELETE", `webhooks/${seg(args, "id")}`);
    case "list_webhook_deliveries":
      return api("GET", `webhooks/${seg(args, "id")}/deliveries`);
    case "replay_webhook_delivery":
      return api("POST", `webhooks/${seg(args, "id")}/deliveries/${seg(args, "delivery")}/replay`);
    case "list_suppressions":
      return api("GET", "suppressions");
    case "add_suppression":
      return api("POST", "suppressions", { email: need(args, "email"), reason: args.reason || "manual" });
    case "remove_suppression":
      return api("DELETE", `suppressions/${seg(args, "email")}`);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized") return;
  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "fairmailer-mcp", version: "0.3.0" },
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const out = await callTool(params?.name, params?.arguments);
      send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] },
      });
    } else if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
        },
      });
    }
  }
});
