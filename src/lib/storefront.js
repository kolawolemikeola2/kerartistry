import { useEffect, useState } from 'react';
import { products as fallbackProducts, categories as fallbackCategories } from '../data';
import { supabase, isSupabaseConfigured } from './supabase';

export function useStorefrontData() {
  const [products, setProducts] = useState(fallbackProducts);
  const [categories, setCategories] = useState(fallbackCategories);
  const [settings, setSettings] = useState({});
  const [loaded, setLoaded] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    Promise.all([
      supabase.from('products').select('*,categories(name),product_images(id,image_url,alt_text,sort_order)').eq('is_active', true).order('created_at', { ascending: false }),
      supabase.from('categories').select('name').eq('is_active', true).order('name'),
      supabase.from('store_settings').select('key,value')
    ]).then(([p, c, s]) => {
      if (!active) return;
      if (!p.error && p.data?.length) setProducts(p.data.map(x => {
        const images = (x.product_images || []).sort((a, b) => a.sort_order - b.sort_order);
        return {
          ...x,
          id: x.id,
          category: x.categories?.name || 'Other',
          image: images[0]?.image_url || '',
          images: images.map(i => i.image_url),
          shortName: x.short_name || x.name,
          tag: x.tag || '',
          active: x.is_active
        };
      }));
      if (!c.error && c.data?.length) setCategories(['All Hair', ...c.data.map(x => x.name)]);
      if (!s.error) setSettings(Object.fromEntries((s.data || []).map(x => [x.key, x.value])));
      setLoaded(true);
    }).catch(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  return { products, categories, settings, loaded };
}
