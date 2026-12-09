-- Keriartistry homepage media and Owner’s Corner public settings.
-- Admin writes still happen only through the authenticated Netlify Functions.
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings
for select to anon, authenticated
using (key in (
  'hero_title','hero_subtitle','hero_eyebrow','hero_image_url','story_image_url',
  'story_slideshow_images','story_title','story_text','owner_corner_enabled',
  'owner_corner_title','owner_name','owner_bio','owner_signature','owner_image_url',
  'announcement_text','business_email','whatsapp_number','delivery_information'
));
