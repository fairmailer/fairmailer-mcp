# fairmailer-mcp

Official zero-dependency Model Context Protocol (MCP) server for [FairMailer](https://fairmailer.com) — send transactional emails, manage hosted templates, inspect delivery/bounce logs, check domain DNS/SPF/DMARC grades, and check workspace quota directly from Claude Desktop, Cursor, Windsurf, or Antigravity.

## Tools (26)

Email
- `send_email` — Queue an email (supports `onboarding@fairmailer.com`, `template_id` + `variables`, `scheduled_at`, `cc`/`bcc`, `tags`, `attachments`). Pass `idempotency_key`, or a retried call sends twice
- `send_batch` — Queue 1–100 emails in one request. A failure part-way leaves earlier messages queued, so pass `idempotency_key` and retry the identical batch
- `list_emails` — Filter recent emails by `status`, `to`, or `tag` (`key:value`)
- `get_email_events` — Inspect an email and its full delivery timeline + SMTP bounce diagnostics

Templates
- `list_templates`, `get_template`, `create_template`, `update_template`, `delete_template` — hosted `{{variable}}` templates

Domains
- `list_domains`, `get_domain`, `add_domain`, `verify_domain`, `delete_domain` — sender domains, the DNS records to create and their verification
- `check_dns` — Public MX/SPF/DMARC deliverability grader (works even without an API key)

Webhooks
- `list_webhooks`, `create_webhook`, `confirm_webhook`, `update_webhook`, `delete_webhook` — endpoints (the signing secret is returned once)
- `list_webhook_deliveries`, `replay_webhook_delivery` — delivery history and replay (the email is never resent)

Suppressions and usage
- `list_suppressions`, `add_suppression`, `remove_suppression`
- `get_usage` — Check current plan, allowance, and remaining emails

Read-only tools carry the MCP `readOnlyHint`, and delete or remove tools carry `destructiveHint`, so clients can skip or require confirmation. Domain, webhook and template changes need a key with the `manage` access level. Creating API keys stays in the dashboard.

## Configuration (Claude Desktop / Cursor / Windsurf / Antigravity)

```json
{
  "mcpServers": {
    "fairmailer": {
      "command": "npx",
      "args": ["-y", "fairmailer-mcp"],
      "env": {
        "FAIRMAILER_API_KEY": "ce_live_..."
      }
    }
  }
}
```

## One-install plugins

For Codex, Claude Code and Gemini CLI, the [FairMailer plugin](https://github.com/fairmailer/fairmailer-ai-agents/tree/main/plugins/fairmailer) bundles this server with three skills (API rules, email best practices and a guided setup). See [fairmailer.com/integrations](https://fairmailer.com/integrations).

## Docker / Glama Usage

`fairmailer-mcp` is a zero-dependency Node.js ESM package and includes a root `Dockerfile` for containerized stdio execution (including [Glama](https://glama.ai/mcp/servers)):

```sh
docker build -t fairmailer-mcp .
docker run --rm -i -e FAIRMAILER_API_KEY=ce_test_... fairmailer-mcp
```

`check_dns` works even without setting `FAIRMAILER_API_KEY`.

## Pricing & Hard Spend Caps

FairMailer enforces hard monthly send caps with **$0 automatic overage fees** (sending pauses at your plan cap instead of generating surprise bills):

| Plan | Price | Monthly Allowance | Delivery Logs |
| --- | --- | --- | --- |
| **Free** | $0/mo | 1,000 live emails/mo (50/day after DNS verification) | 14 days |
| **Indie** | $5/mo | 15,000 emails/mo | 30 days |
| **Startup** | $10/mo | 35,000 emails/mo | 30 days |
| **Growth** | $25/mo | 80,000 emails/mo | 30 days |
| **Enterprise** | $69/mo | 200,000 emails/mo | 30 days |

## Scope & Compliance

- **Transactional email only:** Built for sign-in codes, receipts, password resets, and account updates — not bulk marketing blasts or cold outreach.
- **Honest compliance boundary:** FairMailer does **not** hold HIPAA BAA, PCI DSS, or SOC 2 Type II certifications today.

## Related FairMailer Repositories & Tools

- [fairmailer/fairmailer-node](https://github.com/fairmailer/fairmailer-node) — Official Node.js & TypeScript SDK (`npm install fairmailer`)
- [fairmailer/fairmailer-python](https://github.com/fairmailer/fairmailer-python) — Official Python SDK (`pip install fairmailer`)
- [fairmailer/fairmailer-mcp](https://github.com/fairmailer/fairmailer-mcp) — Official MCP server (`npx fairmailer-mcp`)
- [fairmailer/fairmailer-smtp](https://github.com/fairmailer/fairmailer-smtp) — Local SMTP-to-HTTP relay bridge (`npx fairmailer-smtp`)
- [fairmailer/fairmailer-ai-agents](https://github.com/fairmailer/fairmailer-ai-agents) — Plugins for Claude Code, Codex, and Gemini CLI + multi-language examples
- [fairmailer/fairmailer-salesforce](https://github.com/fairmailer/fairmailer-salesforce) — Free open-source Salesforce 2GP Unlocked Package (`04tgK000000gbCrQAI`)
- Free no-signup tools: [DNS / SPF / DMARC Checker](https://fairmailer.com/tools/dns-check) · [Salesforce SPF Generator](https://fairmailer.com/tools/spf-generator) · [Docs](https://fairmailer.com/docs)

## License

MIT. See [LICENSE](LICENSE).
