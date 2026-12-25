# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
A multi-tenant API relay operator's customers integrate their applications with configured upstream model providers and manage API keys, usage, balances, and account features. Operators and administrators provision channels, models, users, billing, routing, and reliability.

## Product Purpose
Operate an API relay that gives customers a single compatible endpoint to configured upstream model providers, while providing operators controls to provision and maintain the relay. Success is that customers can reach API access and account status quickly and operators can identify and act on service, channel, billing, and user states reliably.

## Capabilities and Constraints
Existing capabilities include public information and pricing pages; sign-in, registration, and recovery; API keys, model access, wallets, usage records, subscriptions, and playground flows; and administrator surfaces for models, channels, user management, logs, billing, and system settings. Preserve current routes, feature availability, provider compatibility, billing behavior, role-based authorization, localization, and API contracts. Treat commercial facts, prices, credentials, availability, and usage figures as live configured data; do not invent them. Responsive web, accessible controls, reduced-motion support, and efficient rendering are required.

## Evidence on Hand
The repository contains the existing React 19 + TypeScript + Rsbuild web app, authenticated console routes, public pricing and account surfaces, internationalized locale files, shared components, and product copy. Do not invent customer, uptime, or performance claims.

## Product Principles
- One relay and endpoint across configured providers.
- Make API access, credentials, account balance, and usage legible to customers.
- Make operations, billing, and system state actionable to operators.
- Preserve role boundaries and never expose secrets in the interface.
- Preserve existing feature contracts and multilingual behavior.

## Accessibility & Inclusion
Use semantic, keyboard-accessible interfaces; support reduced motion; maintain readable contrast and mobile layouts; support the project's configured interface languages.
