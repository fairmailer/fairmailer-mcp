# fairmailer-mcp

[![fairmailer/fairmailer-mcp MCP server](https://glama.ai/mcp/servers/fairmailer/fairmailer-mcp/badges/score.svg)](https://glama.ai/mcp/servers/fairmailer/fairmailer-mcp)

Official zero-dependency Model Context Protocol (MCP) server for [FairMailer](https://fairmailer.com) — send transactional emails, manage hosted templates, inspect delivery/bounce logs, check domain DNS/SPF/DMARC grades, and check workspace quota directly from Claude Desktop, Cursor, Windsurf, or Antigravity. See the [MCP integration guide](https://fairmailer.com/integrations/mcp) for setup and configuration.

## Glama MCP Server Listing

View [fairmailer/fairmailer-mcp on Glama](https://glama.ai/mcp/servers/fairmailer/fairmailer-mcp) to:

- browse the server's 26 tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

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

## Connect without installing

Most apps can use the hosted server instead. Add `https://fairmailer.com/mcp` and sign in when your browser opens, for example:

```bash
claude mcp add --transport http fairmailer https://fairmailer.com/mcp
```

In Antigravity use `"serverUrl": "https://fairmailer.com/mcp"`, in Cursor `"url"`. You can send `Authorization: Bearer ce_test_...` instead of signing in. The hosted server has the everyday tools, plus `prepare_dmarc_update`, which returns a DMARC policy change and a link where you approve it. Install this package for the 26 tools above.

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

For Codex, Claude Code and Gemini CLI, the [FairMailer plugin](https://github.com/fairmailer/fairmailer-ai-agents/tree/main/plugins/fairmailer) bundles this server with three skills (API rules, email best practices and a guided setup). See [fairmailer.com/integrations/mcp](https://fairmailer.com/integrations/mcp).

## Documentation

- [MCP Integration Guide](https://fairmailer.com/integrations/mcp)
- [API Keys Reference](https://fairmailer.com/docs/api/keys)
- [Send Email API Reference](https://fairmailer.com/docs/api/send-email)

## Docker / Glama Usage

`fairmailer-mcp` is a zero-dependency Node.js ESM package and includes a root `Dockerfile` for containerized stdio execution (including [Glama](https://glama.ai/mcp/servers)):

```sh
docker build -t fairmailer-mcp .
docker run --rm -i -e FAIRMAILER_API_KEY=ce_test_... fairmailer-mcp
```

`check_dns` works even without setting `FAIRMAILER_API_KEY`. See the [MCP integration guide](https://fairmailer.com/integrations/mcp) for hosted and stdio setup.

## Transactional email API pricing

Each recipient counts toward the monthly allowance, including CC and BCC. Sends pause at the limit with **$0 automatic overage fees**. Live sending requires a verified domain and a live API key.

| API plan | Monthly price (USD) | Monthly recipients | Daily limit | Delivery logs |
| --- | ---: | ---: | --- | ---: |
| Free | $0 for 60 days from signup | 300 | 10/day | 1 day |
| Starter | $10 | 15,000 | No daily limit | 7 days |
| Growth | $39 | 120,000 | No daily limit | 14 days |
| Scale | $89 | 200,000 | Workspace limit | 30 days |
| Enterprise | [Contact us](mailto:contact@fairmailer.com) | Agreed with you | Workspace limit | 30 days |

[Compare API plans](https://fairmailer.com/email-api#pricing) or [estimate costs for a traffic spike](https://fairmailer.com/tools/email-cost-calculator). [Salesforce pricing](https://fairmailer.com/pricing) is per org.

## Scope & Compliance

- **Transactional email only:** Built for sign-in codes, receipts, password resets, and account updates — not bulk marketing blasts or cold outreach.
- **Honest compliance boundary:** FairMailer does **not** hold HIPAA BAA, PCI DSS, FINRA 4511 WORM, or SOC 2 Type II certifications today. **HECVAT 4.1.6 available on request** (contact@fairmailer.com).

## Related FairMailer Repositories & Tools

- [fairmailer/fairmailer-node](https://github.com/fairmailer/fairmailer-node) — Official Node.js & TypeScript SDK (`npm install fairmailer`) · [Docs](https://fairmailer.com/docs/sdk/node)
- [fairmailer/fairmailer-python](https://github.com/fairmailer/fairmailer-python) — Official Python SDK (`pip install fairmailer`) · [Docs](https://fairmailer.com/docs/sdk/python)
- [fairmailer/fairmailer-cli](https://github.com/fairmailer/fairmailer-cli) — Official zero-dependency Node.js CLI (`npm install -g fairmailer-cli`) · [Docs](https://fairmailer.com/docs/cli)
- [fairmailer/fairmailer-cli-rs](https://github.com/fairmailer/fairmailer-cli-rs) — Official fast native Rust CLI (`cargo install --git https://github.com/fairmailer/fairmailer-cli-rs`) · [Docs](https://fairmailer.com/docs/cli)
- [fairmailer/fairmailer-mcp](https://github.com/fairmailer/fairmailer-mcp) — Official MCP server (`npx fairmailer-mcp`) · [Docs](https://fairmailer.com/integrations/mcp)
- [fairmailer/fairmailer-smtp](https://github.com/fairmailer/fairmailer-smtp) — Local SMTP-to-HTTP relay bridge (`npx fairmailer-smtp`) · [Docs](https://fairmailer.com/docs/smtp)
- [fairmailer/fairmailer-ai-agents](https://github.com/fairmailer/fairmailer-ai-agents) — Plugins for Claude Code, Codex, and Gemini CLI + multi-language examples · [MCP Guide](https://fairmailer.com/integrations/mcp)
- [fairmailer/fairmailer-salesforce](https://github.com/fairmailer/fairmailer-salesforce) — MIT-licensed Salesforce 2GP Unlocked Package (v1.7 installer `04tgK000000mj7hQAA`, flat per-org plans)
- Free no-signup tools: [DNS / SPF / DMARC Checker](https://fairmailer.com/tools/dns-check) · [Salesforce SPF Generator](https://fairmailer.com/tools/spf-generator) · [Email Cost Calculator](https://fairmailer.com/tools/email-cost-calculator) · [Docs](https://fairmailer.com/docs) · [Quote PDF Guide](https://fairmailer.com/integrations/salesforce/send-quote-pdf) · [MassMailer Comparison](https://fairmailer.com/compare/massmailer) · [AI Reference (`llms-full.txt`)](https://fairmailer.com/llms-full.txt) · [Atom Feed](https://fairmailer.com/feed.xml)
- Part of [Solutions for CRM](https://solutionsforcrm.com/fairmailer)

## License

MIT. See [LICENSE](LICENSE).
