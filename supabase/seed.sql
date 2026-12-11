-- MoneyEstate idempotent seed data

INSERT INTO public.properties (
  id, slug, title, status, transaction_type, property_type, price_amount,
  sector, location, bedrooms, bathrooms, area_size, area_unit,
  possession_status, rera_id, description, amenities, images, video_url,
  featured, is_sample
) VALUES
(
  '11111111-1111-4111-8111-111111111101',
  'dlf-almeda-5bhk-sector-73',
  'DLF Almeda 5 BHK Ready to Move',
  'PUBLISHED',
  'BUY',
  'RESIDENTIAL',
  75000000,
  'Sector 73',
  'DLF Almeda, Sector 73, Southern Peripheral Road, Gurugram',
  5,
  4,
  693,
  'sq.yd',
  'Ready to Move',
  'RC/REP/HARERA/GGM/345/77/2019/21',
  'Expansive 5 BHK residence in DLF Almeda, Sector 73 along Southern Peripheral Road. Features a gated low-density township layout, private landscaped lawn, modular kitchen, servant quarters, and seamless connectivity to NH-48 and Golf Course Extension Road.',
  ARRAY['Gated Township', '24x7 Security', 'Clubhouse Access', 'Power Backup', 'Covered Parking', 'Landscaped Park'],
  ARRAY['/photos/dlf-almeda-1.jpg'],
  'https://www.youtube.com/watch?v=ScMzIvxBSi4',
  true,
  false
),
(
  '11111111-1111-4111-8111-111111111102',
  'sector-45-builder-floor-3bhk',
  'Sector 45 Builder Floor 3 BHK',
  'PUBLISHED',
  'BUY',
  'BUILDER_FLOOR',
  24000000,
  'Sector 45',
  'HUDA Sector 45, Near HUDA City Centre Metro, Gurugram',
  3,
  3,
  263,
  'sq.yd',
  'Ready to Move',
  NULL,
  'Newly constructed 3 BHK luxury builder floor in Sector 45 with stilt parking, Schindler lift, Italian marble flooring, and walking-distance access to local markets and HUDA City Centre Metro Station.',
  ARRAY['Stilt Parking', 'Lift', 'Modular Kitchen', 'VRV Air Conditioning', 'Video Door Phone', 'Power Backup'],
  ARRAY['/photos/sample-1.jpg'],
  NULL,
  true,
  true
),
(
  '11111111-1111-4111-8111-111111111103',
  'sector-47-park-facing-4bhk-floor',
  'Sector 47 Park-Facing 4 BHK Floor',
  'PUBLISHED',
  'BUY',
  'BUILDER_FLOOR',
  31500000,
  'Sector 47',
  'Sector 47, Near Subhash Chowk & Sohna Road, Gurugram',
  4,
  4,
  360,
  'sq.yd',
  'Ready to Move',
  NULL,
  'Park-facing 4 BHK independent builder floor in Sector 47 offering wide balconies, abundant natural light, dedicated two-car stilt parking, and quick connectivity to Medanta Hospital and Sohna Road.',
  ARRAY['Park Facing', '2-Car Stilt Parking', 'Private Lift', 'Balcony Deck', 'Gated Lane', 'Full Power Backup'],
  ARRAY['/photos/sample-2.jpg'],
  NULL,
  true,
  true
),
(
  '11111111-1111-4111-8111-111111111104',
  'golf-course-road-luxury-3bhk-apartment',
  'Golf Course Road Luxury 3 BHK Apartment',
  'PUBLISHED',
  'RENT',
  'RESIDENTIAL',
  135000,
  'Sector 42',
  'DLF Golf Course Road, Sector 42, Gurugram',
  3,
  3,
  2450,
  'sq.ft',
  'Ready to Move',
  'HRERA-GGM-2020-112',
  'Semi-furnished 3 BHK high-rise residence on Golf Course Road with Aravalli views, concierge lobby, temperature-controlled pool, and 5-minute access to Cyber City and Rapid Metro.',
  ARRAY['Swimming Pool', 'Concierge', 'Gymnasium', '24x7 Security', 'Clubhouse', 'Basement Parking'],
  ARRAY['/photos/sample-3.jpg'],
  NULL,
  false,
  true
),
(
  '11111111-1111-4111-8111-111111111105',
  'dlf-phase-2-independent-4bhk-residence',
  'DLF Phase 2 Independent 4 BHK Residence',
  'PUBLISHED',
  'BUY',
  'RESIDENTIAL',
  58000000,
  'DLF Phase 2',
  'DLF Phase 2, Near CyberHub & MG Road, Gurugram',
  4,
  4,
  400,
  'sq.yd',
  'Ready to Move',
  NULL,
  'Prime 4 BHK independent residence in DLF Phase 2 with wide tree-lined frontage, private terrace garden, staff quarters, and immediate access to CyberHub, MG Road, and IFFCO Chowk.',
  ARRAY['Terrace Garden', 'Staff Quarters', '4-Car Parking', '24x7 Security', 'Modular Kitchen', 'Power Backup'],
  ARRAY['/photos/sample-4.jpg'],
  NULL,
  false,
  true
),
(
  '11111111-1111-4111-8111-111111111106',
  'sohna-road-grade-a-retail-office-suite',
  'Sohna Road Grade-A Retail & Office Suite',
  'PUBLISHED',
  'BUY',
  'COMMERCIAL',
  11000000,
  'Sector 48',
  'Sohna Road Business Corridor, Sector 48, Gurugram',
  0,
  1,
  1150,
  'sq.ft',
  'Ready to Move',
  'RC/REP/HARERA/GGM/412/144/2020/28',
  'High-visibility Grade-A commercial retail and office suite on Sohna Road with double-height glazing, central air conditioning, high-speed elevators, and strong corporate rental demand.',
  ARRAY['Central AC', 'High-Speed Elevators', 'Visitor Parking', '100% Power Backup', '24x7 CCTV', 'Fire Compliant'],
  ARRAY['/photos/sample-5.jpg'],
  NULL,
  false,
  true
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.testimonials (
  id, client_name, client_location, review, rating, is_published
) VALUES
(
  '22222222-2222-4222-8222-222222222201',
  'Rajesh & Meera Malhotra',
  'Sector 45, Gurugram',
  'Vikas Singh guided us through three builder floor options in Sector 45 with complete clarity on registry paperwork and builder credentials. Zero pushy sales tactics and smooth closing.',
  5,
  true
),
(
  '22222222-2222-4222-8222-222222222202',
  'Ankur Verma',
  'DLF Phase 2, Gurugram',
  'We relocated from Bengaluru and needed an independent residence near CyberHub within two weeks. MoneyEstate shortlisted only verified properties and handled the entire negotiation.',
  5,
  true
),
(
  '22222222-2222-4222-8222-222222222203',
  'Dr. Sunita Rao',
  'Sector 39, Gurugram',
  'Being close to Medanta, we wanted a reliable advisor for a family home in Sector 39–47. Vikas gave us honest market comparables and saved us months of weekend visits.',
  5,
  true
),
(
  '22222222-2222-4222-8222-222222222204',
  'Siddharth Kapoor',
  'Golf Course Road, Gurugram',
  'Transparent advisory from day one. Every RERA detail, maintenance charge, and lease clause was explained upfront before we signed our Golf Course Road apartment.',
  5,
  true
),
(
  '22222222-2222-4222-8222-222222222205',
  'Neha & Vikram Tandon',
  'Sector 73, Gurugram',
  'Touring DLF Almeda with MoneyEstate felt effortless. Vikas coordinated the owner meeting, bank valuation, and legal due diligence without any last-minute surprises.',
  5,
  true
),
(
  '22222222-2222-4222-8222-222222222206',
  'Harshvardhan Gupta',
  'Sohna Road, Gurugram',
  'Bought a commercial suite on Sohna Road for my practice. Their yield breakdown and tenant demand data were spot-on compared to other brokers we spoke with.',
  5,
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.site_settings (
  id, business_name, director_name, phone, whatsapp, email,
  office_address, business_hours, rera_note
) VALUES (
  1,
  'MoneyEstate',
  'Vikas Singh',
  '+919910003577',
  '919910003577',
  'moneyestate.singh@gmail.com',
  '441 Sector 39 Rd Near Medanta Hospital Sector 39 Gurugram 122003',
  'Everyday 9:00 AM - 8:00 PM',
  'Transparent Real Estate Advisory & Due Diligence — Gurugram'
)
ON CONFLICT (id) DO UPDATE SET
  business_name = EXCLUDED.business_name,
  director_name = EXCLUDED.director_name,
  phone = EXCLUDED.phone,
  whatsapp = EXCLUDED.whatsapp,
  email = EXCLUDED.email,
  office_address = EXCLUDED.office_address,
  business_hours = EXCLUDED.business_hours,
  rera_note = EXCLUDED.rera_note;
