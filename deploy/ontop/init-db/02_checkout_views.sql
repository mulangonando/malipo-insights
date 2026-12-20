-- Phase 2 — CheckoutData JSON extraction.
-- Flattens the Checkouts.CheckoutData JSON blob into columns Ontop can map to
-- :Merchant / :Biller / :Vehicle / :TaxDetail. Runs on first DB boot (after 01).
--
-- MariaDB 10.4 has NO JSON_TABLE (10.6+) — use JSON_UNQUOTE(JSON_EXTRACT(...)).
-- Each path is tolerant: it reads the nested eTIMS shape and falls back (COALESCE)
-- to the old flat keys ({"merchant":"..","vatNumber":"..","vehicle":".."}), so an
-- instance still on the old seed doesn't break. A missing path yields NULL, which
-- Ontop drops (no triple emitted) rather than minting an empty value.

USE malipo;

CREATE OR REPLACE VIEW v_checkout_parties AS
SELECT
  c.Id AS CheckoutId,

  -- party (biller / merchant — same org in our data)
  COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant.name')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.name')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant'))        -- flat fallback
  ) AS PartyName,
  COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.id')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant.id'))
  ) AS PartyId,
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.billerType')) AS BillerType,
  COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.taxPin')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vatNumber'))       -- flat fallback
  ) AS TaxPin,
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant.region'))   AS Region,

  -- a non-null, URL-safe key for the party IRI (id if present, else slug of name)
  REPLACE(COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.id')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant.id')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant.name')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.biller.name')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.merchant'))
  ), ' ', '_') AS PartyKey,

  -- vehicle
  COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle.registrationNumber')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle'))         -- flat fallback
  ) AS VehicleReg,
  REPLACE(COALESCE(
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle.registrationNumber')),
    JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle'))
  ), ' ', '_') AS VehicleKey,
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle.make'))      AS VehicleMake,
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vehicle.model'))     AS VehicleModel,

  -- tax
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vat'))               AS VatRate,
  JSON_UNQUOTE(JSON_EXTRACT(c.CheckoutData, '$.vatAmount'))         AS VatAmount

FROM Checkouts c;
