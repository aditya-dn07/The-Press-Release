# Resend sender verification

Prepared 12 December 2026 from the signed-in Resend domain page. These are public DNS records, not API credentials. Domain status is pending; no records have been published by the agent.

Sender: no-reply@updates.digitalneighbour.nz. Sending region: Tokyo. Receiving is disabled.

Add the following records in the authoritative DNS zone for digitalneighbour.nz. Names below are relative to that zone; if your provider requires full names, append .digitalneighbour.nz once. Preserve existing records, especially root mail MX/SPF records.

| Type | Name | Content | TTL |
|---|---|---|---|
| TXT | resend._domainkey.updates | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC/EDu05/+HYFjeI8GqutCFhiCqkWlzSb6jjJ5ytTLIPO5jF3Pn/1G9WS+9i4AROMLS9OBKBp9paycjcEePLKGVqHdSFGdCAZ1M/6V0kBO470nv4/8vPnwZYARoWrKRIaSQh51/VoFIADF/nbi6sjPrJzQIFrxPLzgUO2CqhFkhVQIDAQAB | Auto/default |
| CNAME | rsend.updates | rsend-apne1.forge.rmta.net | Auto/default |
| CNAME | send.updates | send.forge.rmta.net | Auto/default |

Use DNS-only CNAME records if the provider offers an HTTP proxy toggle. After publishing, recheck [the Resend domain](https://resend.com/domains/f10f31bd-1dd4-488d-87d9-4c2acdc2a656) and require verified status. The exact displayed records remain authoritative if the domain is re-created or its sending region changes.

Authoritative nameservers currently resolve to ns1.digitalneighbour.nz and ns2.digitalneighbour.nz. The DNS-control-panel provider/access is still required. This document does not claim ownership or DNS changes.

A restricted Resend sending key must subsequently be created with explicit action-time confirmation, then entered only in the existing Render API secrets. Do not put API keys in this file or chat.
