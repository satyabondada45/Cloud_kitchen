-- ============================================================================
-- Cloud Kitchen Management & Online Ordering System
-- Development Menu Catalog Seed Data (No Plaintext Passwords)
--
-- IMPORTANT:
--   To seed the three RBAC user accounts (Admin, Restaurant, Customer) with
--   secure PHP password_hash() digests, run:
--       php database/seed-users.php
-- ============================================================================

USE `cloud_kitchen`;

-- 1. Seed Roles
INSERT INTO `roles` (`slug`, `name`, `description`) VALUES
  ('admin', 'Platform Administrator', 'Full oversight of centralized menu, categories, orders, restaurants, and revenue analytics'),
  ('restaurant', 'Cloud Kitchen Partner', 'Manages incoming orders, preparation times, kitchen status flow, and order invoices'),
  ('customer', 'Registered Customer', 'Browses centralized menu, manages cart, places orders, tracks live preparation, and views invoices')
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `description` = VALUES(`description`);

-- 2. Seed Dynamic Menu Categories
INSERT INTO `categories` (`name`, `slug`, `description`, `display_order`, `is_active`) VALUES
  ('Starters', 'starters', 'Charcoal-grilled kebabs, crisp fritters, and small plates crafted to awaken the palate.', 1, 1),
  ('Biryani', 'biryani', 'Aged basmati rice slow-sealed in dum with whole spices, saffron, and caramelized onions.', 2, 1),
  ('Main Course', 'main-course', 'Rich, slow-simmered regional curries and signature house gravies.', 3, 1),
  ('Bread', 'bread', 'Hand-stretched tandoori naan, flaky parathas, and whole-wheat rotis.', 4, 1),
  ('Rice', 'rice', 'Fragrant jeera pulao, ghee rice, and steamed aromatic classics.', 5, 1),
  ('Chinese', 'chinese', 'Wok-tossed Indo-Asian classics finished with toasted sesame and scallions.', 6, 1),
  ('Beverages', 'beverages', 'Cooler infusions, masala chaas, cold brews, and traditional lassi.', 7, 1),
  ('Desserts', 'desserts', 'Slow-reduced saffron desserts, warm gulab jamun, and artisanal sweets.', 8, 1),
  ('Combos', 'combos', 'Thoughtfully curated single and family meal boxes.', 9, 1),
  ('Specials', 'specials', 'Seasonal chef-signature creations prepared in small daily batches.', 10, 1)
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `display_order` = VALUES(`display_order`);

-- 3. Seed Centralized Menu Items (Single Source of Truth)
INSERT INTO `menu_items` (
  `category_id`, `name`, `slug`, `description`, `price`, `image_path`,
  `dietary_type`, `prep_time_minutes`, `is_available`, `is_featured`, `is_active`
)
SELECT c.id, v.name, v.slug, v.description, v.price, v.image_path, v.dietary_type, v.prep_time_minutes, v.is_available, v.is_featured, 1
FROM (
  SELECT 'biryani' AS cat_slug, 'Hyderabadi Chicken Dum Biryani' AS name, 'hyderabadi-chicken-dum-biryani' AS slug, 'Long-grain aged basmati layered with marinated chicken, Kashmiri saffron, mint, and crisp shallots, served with mirchi ka salan and burani raita.' AS description, 280.00 AS price, '/uploads/menu/chicken-biryani.svg' AS image_path, 'non_veg' AS dietary_type, 25 AS prep_time_minutes, 1 AS is_available, 1 AS is_featured
  UNION ALL SELECT 'biryani', 'Subz Zafrani Dum Biryani', 'subz-zafrani-dum-biryani', 'Seasonal garden vegetables and paneer simmered in aromatic whole spices, sealed with saffron basmati and roasted cashews.', 240.00, '/uploads/menu/veg-biryani.svg', 'veg', 22, 1, 1
  UNION ALL SELECT 'starters', 'Smoked Paneer Tikka', 'smoked-paneer-tikka', 'Cottage cheese cubes marinated in hung curd, Kashmiri chilli, and carom seeds, finished over glowing charcoal with charred peppers.', 230.00, '/uploads/menu/paneer-tikka.svg', 'veg', 18, 1, 1
  UNION ALL SELECT 'starters', 'Murgh Malai Kebab', 'murgh-malai-kebab', 'Silky chicken morsels steeped in cream, white pepper, and green cardamom, roasted until delicately golden.', 270.00, '/uploads/menu/malai-kebab.svg', 'non_veg', 20, 1, 0
  UNION ALL SELECT 'main-course', 'Old Delhi Butter Chicken', 'old-delhi-butter-chicken', 'Tandoor-charred chicken simmered in a velvety heirloom tomato and fenugreek gravy finished with cultured butter.', 310.00, '/uploads/menu/butter-chicken.svg', 'non_veg', 25, 1, 1
  UNION ALL SELECT 'main-course', '24-Hour Dal Makhani', '24-hour-dal-makhani', 'Whole black urad lentils slow-simmered overnight over embers with ginger, tomato puree, and farm cream.', 220.00, '/uploads/menu/dal-makhani.svg', 'veg', 15, 1, 1
  UNION ALL SELECT 'bread', 'Garlic Butter Naan', 'garlic-butter-naan', 'Hand-stretched leavened flatbread blistered in the clay tandoor and brushed with roasted garlic butter and coriander.', 65.00, '/uploads/menu/garlic-naan.svg', 'veg', 10, 1, 0
  UNION ALL SELECT 'bread', 'Laccha Paratha', 'laccha-paratha', 'Multi-layered crisp whole-wheat flatbread brushed with clarified butter.', 60.00, '/uploads/menu/laccha-paratha.svg', 'veg', 10, 1, 0
  UNION ALL SELECT 'rice', 'Ghee Jeera Pulao', 'ghee-jeera-pulao', 'Fluffy basmati rice tempered in pure cow ghee with roasted cumin and bay leaf.', 150.00, '/uploads/menu/jeera-rice.svg', 'veg', 12, 1, 0
  UNION ALL SELECT 'chinese', 'Chilli Garlic Hakka Noodles', 'chilli-garlic-hakka-noodles', 'High-flame wok-tossed artisanal noodles with crunchy bell peppers, baby corn, burnt garlic, and spring onions.', 210.00, '/uploads/menu/hakka-noodles.svg', 'vegan', 15, 1, 0
  UNION ALL SELECT 'beverages', 'Kesar Badam Thandai', 'kesar-badam-thandai', 'Chilled almond milk infused with saffron strands, rose petals, cardamom, and crushed pistachios.', 120.00, '/uploads/menu/kesar-thandai.svg', 'veg', 5, 1, 1
  UNION ALL SELECT 'desserts', 'Warm Saffron Gulab Jamun', 'warm-saffron-gulab-jamun', 'Soft khoya dumplings steeped in warm cardamom-saffron syrup, garnished with silvered pistachios (2 pcs).', 110.00, '/uploads/menu/gulab-jamun.svg', 'veg', 8, 1, 1
  UNION ALL SELECT 'combos', 'Royal Biryani Feast Box', 'royal-biryani-feast-box', 'Chicken Dum Biryani paired with 2 pieces of Murgh Malai Kebab, raita, and a warm Gulab Jamun.', 390.00, '/uploads/menu/feast-combo.svg', 'non_veg', 28, 1, 0
  UNION ALL SELECT 'specials', 'Chef Special Nalli Nihari', 'chef-special-nalli-nihari', 'Slow-braised lamb shank stewed with long pepper and rose water. Prepared in limited evening batches.', 420.00, '/uploads/menu/nalli-nihari.svg', 'non_veg', 30, 0, 0
) AS v
INNER JOIN `categories` c ON c.slug = v.cat_slug
ON DUPLICATE KEY UPDATE
  `price` = VALUES(`price`),
  `is_available` = VALUES(`is_available`),
  `image_path` = VALUES(`image_path`);
