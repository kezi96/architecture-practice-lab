/* =========================================================================
   GENERATED FILE — do not edit. Source: data/estates/retail-reference.json. Rebuild with scripts/check-all.py --fix.
   -------------------------------------------------------------------------
   The shared estate this activity uses, embedded so the folder works on its
   own. Read it as APL_ESTATE; it is data, never state, and two copies of an
   activity on one page share it harmlessly.

   Everything in `owns` is a fact about THIS estate. It is not a property of
   the product category, and no activity may present it as one.
   ========================================================================= */

var APL_ESTATE = {
  "id": "retail-reference",
  "name": "Contoso Retail",
  "summary": "A mid-sized retailer selling online and through a small number of stores. Enough systems to be realistic, few enough to hold in your head.",
  "ownsNote": "Authoritative in this estate. Another organisation running the same products may distribute ownership differently.",
  "systems": [
    {
      "id": "sys-web",
      "name": "Customer website",
      "category": "Bespoke web application",
      "sourcing": "bespoke",
      "vendorExample": null,
      "owns": [
        "the basket before checkout"
      ],
      "consumes": [
        "product catalogue",
        "customer identity"
      ],
      "interfaces": [
        "HTTPS to the order service",
        "redirect to the payment provider"
      ],
      "note": "Written in-house. Holds nothing durable: a basket that is never checked out is lost, and that is deliberate."
    },
    {
      "id": "sys-orders",
      "name": "Order service",
      "category": "Bespoke application",
      "sourcing": "bespoke",
      "vendorExample": null,
      "owns": [
        "the order",
        "order status"
      ],
      "consumes": [
        "customer record",
        "stock position",
        "payment result"
      ],
      "interfaces": [
        "REST API",
        "publishes order events to the integration platform"
      ],
      "note": "The only system that may change an order's status. Everything else reads it."
    },
    {
      "id": "sys-crm",
      "name": "Customer platform",
      "category": "CRM",
      "sourcing": "vendor SaaS",
      "vendorExample": "Microsoft Dynamics 365; Salesforce is the same category",
      "owns": [
        "customer contact details",
        "consent and marketing preferences",
        "cases"
      ],
      "consumes": [
        "order history"
      ],
      "interfaces": [
        "vendor REST API",
        "webhooks on record change"
      ],
      "note": "Authoritative for who the customer is and how they may be contacted — in this estate. It is not authoritative for what they bought."
    },
    {
      "id": "sys-erp",
      "name": "Finance and inventory",
      "category": "ERP",
      "sourcing": "COTS, self-hosted",
      "vendorExample": "SAP; Dynamics 365 Finance is the same category",
      "owns": [
        "the invoice",
        "the general ledger",
        "supplier records"
      ],
      "consumes": [
        "confirmed orders",
        "stock movements"
      ],
      "interfaces": [
        "nightly batch export",
        "vendor API for invoice retrieval"
      ],
      "note": "Also holds a customer record, for billing. It is not the same record as the CRM's, and the two are reconciled rather than shared."
    },
    {
      "id": "sys-idp",
      "name": "Identity provider",
      "category": "Identity provider",
      "sourcing": "vendor SaaS",
      "vendorExample": "Microsoft Entra ID; Okta is the same category",
      "owns": [
        "staff accounts",
        "group membership",
        "service principals"
      ],
      "consumes": [],
      "interfaces": [
        "OpenID Connect",
        "SAML for older applications"
      ],
      "note": "Owns staff identity. Customer identity is separate and lives with the website's own sign-in."
    },
    {
      "id": "sys-itsm",
      "name": "Service management",
      "category": "ITSM",
      "sourcing": "vendor SaaS",
      "vendorExample": "ServiceNow",
      "owns": [
        "incidents",
        "changes",
        "the configuration item list"
      ],
      "consumes": [
        "staff identity",
        "system health alerts"
      ],
      "interfaces": [
        "vendor REST API",
        "inbound email"
      ],
      "note": "Owns how work on systems is tracked. It does not own the systems, and its configuration item list is a description that can be wrong."
    },
    {
      "id": "sys-ipaas",
      "name": "Integration platform",
      "category": "iPaaS",
      "sourcing": "vendor SaaS",
      "vendorExample": null,
      "owns": [
        "nothing of its own"
      ],
      "consumes": [
        "everything it routes"
      ],
      "interfaces": [
        "connectors to each system",
        "a message queue",
        "scheduled file transfers"
      ],
      "note": "Owns no business data. That is the point of it, and also why an outage here is felt everywhere at once."
    },
    {
      "id": "sys-db",
      "name": "Operational database",
      "category": "Relational database",
      "sourcing": "self-hosted",
      "vendorExample": "SQL Server; PostgreSQL is the same category",
      "owns": [
        "storage for the order service"
      ],
      "consumes": [],
      "interfaces": [
        "private network only, reachable from the order service"
      ],
      "note": "Not a system in its own right so much as where one system keeps its state. Drawn separately because its availability and backup are separate questions."
    },
    {
      "id": "sys-pay",
      "name": "Payment provider",
      "category": "External service",
      "sourcing": "external third party",
      "vendorExample": null,
      "owns": [
        "the payment",
        "card details"
      ],
      "consumes": [
        "an amount and a reference"
      ],
      "interfaces": [
        "hosted payment page",
        "webhook on settlement"
      ],
      "note": "Outside the organisation entirely. Card details deliberately never enter this estate."
    },
    {
      "id": "sys-warehouse",
      "name": "Warehouse management",
      "category": "COTS",
      "sourcing": "COTS, self-hosted",
      "vendorExample": null,
      "owns": [
        "stock location",
        "picking and despatch"
      ],
      "consumes": [
        "orders to fulfil"
      ],
      "interfaces": [
        "file drop over SFTP",
        "status file returned"
      ],
      "note": "Runs in the warehouse building. Exchanges files rather than calls, which is why fulfilment is not immediate."
    },
    {
      "id": "sys-legacy",
      "name": "Stock forecasting",
      "category": "Legacy application",
      "sourcing": "bespoke, unmaintained",
      "vendorExample": null,
      "owns": [
        "the reorder forecast"
      ],
      "consumes": [
        "a nightly extract of stock movements"
      ],
      "interfaces": [
        "overnight file only"
      ],
      "note": "Nobody left has changed it. It accepts a file once a night and that constraint shapes anything that depends on it."
    },
    {
      "id": "sys-warehouse-bi",
      "name": "Reporting",
      "category": "Data warehouse and BI",
      "sourcing": "vendor SaaS",
      "vendorExample": "Power BI over a cloud warehouse; the category is the same everywhere",
      "owns": [
        "copies, and nothing original"
      ],
      "consumes": [
        "extracts from most other systems"
      ],
      "interfaces": [
        "scheduled extracts",
        "change data capture from the operational database"
      ],
      "note": "Every figure here is a copy of a fact owned somewhere else, and is as old as its last extract."
    },
    {
      "id": "sys-notify",
      "name": "Notification service",
      "category": "Bespoke application",
      "sourcing": "bespoke",
      "vendorExample": null,
      "owns": [
        "nothing at all"
      ],
      "consumes": [
        "customer contact details",
        "order status"
      ],
      "interfaces": [
        "email and SMS delivery",
        "reads the details it sends from another system"
      ],
      "note": "Sends messages to customers and stores none of what it sends. Whatever it puts in a message is only as current as the source it read it from."
    }
  ]
};
