-- Malipo GenAI schema — matches the EF Core MySql migration exactly.
-- Runs automatically when the MariaDB container first starts.

CREATE DATABASE IF NOT EXISTS malipo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE malipo;

CREATE TABLE Checkouts (
  Id          char(36)  NOT NULL,
  CheckoutData longtext NOT NULL,
  PRIMARY KEY (Id)
);

CREATE TABLE Clusters (
  Id          char(36) NOT NULL,
  ClusterCode int      NOT NULL AUTO_INCREMENT,
  IsActive    tinyint(1) NOT NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY IX_Clusters_ClusterCode (ClusterCode)
);

CREATE TABLE ClusterItems (
  Id              char(36)     NOT NULL,
  CheckoutDate    datetime(6)  NOT NULL,
  CheckoutId      char(36)     NOT NULL,
  ClusterId       char(36)     NOT NULL,
  ClusterItemCode int          NOT NULL,
  ClusteredAt     datetime(6)  NOT NULL,
  Name            longtext     NOT NULL,
  UnitPrice       double       NOT NULL,
  PRIMARY KEY (Id),
  UNIQUE KEY IX_ClusterItems_ClusterItemCode (ClusterItemCode),
  KEY IX_ClusterItems_CheckoutId (CheckoutId),
  KEY IX_ClusterItems_ClusterId (ClusterId),
  CONSTRAINT FK_ClusterItems_Checkouts FOREIGN KEY (CheckoutId)
    REFERENCES Checkouts (Id) ON DELETE CASCADE,
  CONSTRAINT FK_ClusterItems_Clusters  FOREIGN KEY (ClusterId)
    REFERENCES Clusters  (Id) ON DELETE CASCADE
);

-- ── Seed data (Kenyan eTIMS-style demo) ─────────────────────────────────────
-- CheckoutData is a nested JSON blob (biller / merchant / vehicle / VAT), the
-- shape Phase 2 extraction (v_checkout_parties) reads. KES prices; VAT 16%.
INSERT INTO Checkouts (Id, CheckoutData) VALUES
  ('aaaa0001-0000-0000-0000-000000000001',
   '{"biller":{"name":"Shell Kenya CBD","id":"SHL-CBD-01","billerType":"MERCHANT","taxPin":"P051234567A"},"merchant":{"name":"Shell Kenya CBD","id":"SHL-CBD-01","region":"Nairobi CBD"},"vehicle":{"registrationNumber":"KDA 123A","make":"Toyota","model":"Hilux","mileage":84200},"vat":16.0,"vatAmount":111.20}'),
  ('aaaa0002-0000-0000-0000-000000000002',
   '{"biller":{"name":"Shell Kenya CBD","id":"SHL-CBD-01","billerType":"MERCHANT","taxPin":"P051234567A"},"merchant":{"name":"Shell Kenya CBD","id":"SHL-CBD-01","region":"Nairobi CBD"},"vehicle":{"registrationNumber":"KDA 123A","make":"Toyota","model":"Hilux","mileage":84850},"vat":16.0,"vatAmount":221.12}'),
  ('aaaa0003-0000-0000-0000-000000000003',
   '{"biller":{"name":"Total Westlands","id":"TTL-WST-02","billerType":"MERCHANT","taxPin":"P051987654B"},"merchant":{"name":"Total Westlands","id":"TTL-WST-02","region":"Nairobi Westlands"},"vehicle":{"registrationNumber":"KDG 456B","make":"Isuzu","model":"D-Max","mileage":52300},"vat":16.0,"vatAmount":103.76}'),
  ('aaaa0004-0000-0000-0000-000000000004',
   '{"biller":{"name":"Total Westlands","id":"TTL-WST-02","billerType":"MERCHANT","taxPin":"P051987654B"},"merchant":{"name":"Total Westlands","id":"TTL-WST-02","region":"Nairobi Westlands"},"vehicle":{"registrationNumber":"KDG 456B","make":"Isuzu","model":"D-Max","mileage":53010},"vat":16.0,"vatAmount":212.64}'),
  ('aaaa0005-0000-0000-0000-000000000005',
   '{"biller":{"name":"Rubis Mombasa Road","id":"RUB-MSA-03","billerType":"MERCHANT","taxPin":"P052112233C"},"merchant":{"name":"Rubis Mombasa Road","id":"RUB-MSA-03","region":"Nairobi Mombasa Road"},"vehicle":{"registrationNumber":"KCY 789C","make":"Nissan","model":"Navara","mileage":121400},"vat":16.0,"vatAmount":125.12}'),
  ('aaaa0006-0000-0000-0000-000000000006',
   '{"biller":{"name":"Rubis Mombasa Road","id":"RUB-MSA-03","billerType":"MERCHANT","taxPin":"P052112233C"},"merchant":{"name":"Rubis Mombasa Road","id":"RUB-MSA-03","region":"Nairobi Mombasa Road"},"vehicle":{"registrationNumber":"KCY 789C","make":"Nissan","model":"Navara","mileage":122050},"vat":16.0,"vatAmount":103.20}');

INSERT INTO Clusters (Id, ClusterCode, IsActive) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', 1, 1),   -- Fuel
  ('bbbb0002-0000-0000-0000-000000000002', 2, 1),   -- Car care
  ('bbbb0003-0000-0000-0000-000000000003', 3, 1);   -- Lubricants

INSERT INTO ClusterItems
  (Id, CheckoutDate, CheckoutId, ClusterId, ClusterItemCode, ClusteredAt, Name, UnitPrice)
VALUES
  -- Shell CBD
  ('cccc0001-0000-0000-0000-000000000001', '2024-11-01 08:30:00', 'aaaa0001-0000-0000-0000-000000000001', 'bbbb0001-0000-0000-0000-000000000001', 1001, '2024-11-01 08:31:00', 'Unleaded 95 Fuel',        195.00),
  ('cccc0002-0000-0000-0000-000000000002', '2024-11-01 08:30:00', 'aaaa0001-0000-0000-0000-000000000001', 'bbbb0002-0000-0000-0000-000000000002', 1002, '2024-11-01 08:31:00', 'Car Wash Premium',        500.00),
  ('cccc0003-0000-0000-0000-000000000003', '2024-11-08 14:00:00', 'aaaa0002-0000-0000-0000-000000000002', 'bbbb0001-0000-0000-0000-000000000001', 1003, '2024-11-08 14:01:00', 'Diesel 50ppm',            182.00),
  ('cccc0004-0000-0000-0000-000000000004', '2024-11-08 14:00:00', 'aaaa0002-0000-0000-0000-000000000002', 'bbbb0003-0000-0000-0000-000000000003', 1004, '2024-11-08 14:01:00', 'Engine Oil 5W-30',       1200.00),
  -- Total Westlands
  ('cccc0005-0000-0000-0000-000000000005', '2024-11-03 09:15:00', 'aaaa0003-0000-0000-0000-000000000003', 'bbbb0001-0000-0000-0000-000000000001', 1005, '2024-11-03 09:16:00', 'Unleaded 95 Fuel',        198.50),
  ('cccc0006-0000-0000-0000-000000000006', '2024-11-03 09:15:00', 'aaaa0003-0000-0000-0000-000000000003', 'bbbb0002-0000-0000-0000-000000000002', 1006, '2024-11-03 09:16:00', 'Windscreen Wiper Fluid',  450.00),
  ('cccc0007-0000-0000-0000-000000000007', '2024-11-12 11:45:00', 'aaaa0004-0000-0000-0000-000000000004', 'bbbb0001-0000-0000-0000-000000000001', 1007, '2024-11-12 11:46:00', 'Diesel 50ppm',            179.00),
  ('cccc0008-0000-0000-0000-000000000008', '2024-11-12 11:45:00', 'aaaa0004-0000-0000-0000-000000000004', 'bbbb0003-0000-0000-0000-000000000003', 1008, '2024-11-12 11:46:00', 'Engine Oil 5W-30',       1150.00),
  -- Rubis Mombasa Road (1009 is a deliberate fuel-price outlier)
  ('cccc0009-0000-0000-0000-000000000009', '2024-11-05 16:20:00', 'aaaa0005-0000-0000-0000-000000000005', 'bbbb0001-0000-0000-0000-000000000001', 1009, '2024-11-05 16:21:00', 'Unleaded 95 Fuel',        262.00),
  ('cccc0010-0000-0000-0000-000000000010', '2024-11-05 16:20:00', 'aaaa0005-0000-0000-0000-000000000005', 'bbbb0002-0000-0000-0000-000000000002', 1010, '2024-11-05 16:21:00', 'Car Wash Premium',        520.00),
  ('cccc0011-0000-0000-0000-000000000011', '2024-11-15 10:05:00', 'aaaa0006-0000-0000-0000-000000000006', 'bbbb0001-0000-0000-0000-000000000001', 1011, '2024-11-15 10:06:00', 'Diesel 50ppm',            185.00),
  ('cccc0012-0000-0000-0000-000000000012', '2024-11-15 10:05:00', 'aaaa0006-0000-0000-0000-000000000006', 'bbbb0002-0000-0000-0000-000000000002', 1012, '2024-11-15 10:06:00', 'Windscreen Wiper Fluid',  460.00);
