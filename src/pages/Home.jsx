import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, BadgeCheck, Truck, HeartHandshake } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useStorefrontData } from '../lib/storefront';

function parseSlides(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(item => item?.url) : [];
  } catch { return []; }
}

export default function Home() {
  const { products, categories, settings } = useStorefrontData();
  const [storyIndex, setStoryIndex] = useState(0);
  const slides = useMemo(() => parseSlides(settings.story_slideshow_images), [settings.story_slideshow_images]);
  const slidesConfigured = Object.prototype.hasOwnProperty.call(settings, 'story_slideshow_images');
  const storyImages = useMemo(() => slidesConfigured ? slides : (settings.story_image_url ? [{ url: settings.story_image_url }] : []), [slidesConfigured, slides, settings.story_image_url]);
  useEffect(() => {
    if (storyImages.length < 2) return undefined;
    const timer = window.setInterval(() => setStoryIndex(index => (index + 1) % storyImages.length), 3000);
    return () => window.clearInterval(timer);
  }, [storyImages]);
  useEffect(() => { setStoryIndex(0); }, [storyImages]);

  const heroTitle = settings.hero_title || 'Beauty that speaks for itself.';
  return <>
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow light-eyebrow">{settings.hero_eyebrow || 'THE KERIARTISTRY EDIT'}</span><h1>{heroTitle}</h1><p>{settings.hero_subtitle || 'Exceptional human hair, thoughtfully selected for the woman who knows her worth.'}</p><div className="hero-buttons"><Link className="button button-light" to="/shop">Shop the collection <ArrowRight size={16}/></Link><a className="text-link light-link" href="#story">Discover our story <ArrowDownRight size={16}/></a></div><div className="hero-caption">QUALITY HAIR. TIMELESS CONFIDENCE.</div></div>
      <div className="hero-visual">{settings.hero_image_url ? <img key={settings.hero_image_url} src={settings.hero_image_url} alt="Keriartistry beauty campaign portrait"/> : <div className="hero-image-placeholder" aria-label="Hero image will appear here"/>}<div className="hero-stamp">THE<br/>HAIR<br/>EDIT <span>✳</span></div></div>
    </section>
    <section className="benefits wrap"><div><BadgeCheck/><span>Carefully selected quality</span></div><div><Truck/><span>Delivery across Nigeria</span></div><div><HeartHandshake/><span>Personal customer care</span></div></section>
    <section className="section wrap" id="collections"><div className="section-heading"><div><span className="eyebrow">FIND YOUR SIGNATURE</span><h2>Shop by <em>collection.</em></h2></div><Link className="text-link" to="/shop">View all collections <ArrowRight size={16}/></Link></div><div className="category-grid">{categories.slice(1,5).map((category,i)=><Link to={`/shop?category=${encodeURIComponent(category)}`} className={`category-tile category-${i+1}`} key={category}><span>{category}</span><ArrowRight size={18}/></Link>)}</div></section>
    <section className="section featured-section"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">THE KERIARTISTRY SELECTION</span><h2>Considered <em>essentials.</em></h2><p className="section-subtitle">Discover the pieces our clients come back for.</p></div><Link className="text-link" to="/shop">Shop all hair <ArrowRight size={16}/></Link></div><div className="product-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div></div></section>
    <section className="story-section" id="story"><div className="story-image">{storyImages.length > 0 && <img key={storyImages[storyIndex]?.url} src={storyImages[storyIndex]?.url} alt="Keriartistry story and hair collection"/>}{storyImages.length > 1 && <div className="story-dots">{storyImages.map((item,index)=><button key={item.url} aria-label={`Show story image ${index+1}`} className={index===storyIndex?'active':''} onClick={()=>setStoryIndex(index)}/>)}</div>}</div><div className="story-copy"><span className="eyebrow">THE KERIARTISTRY PROMISE</span><h2>{settings.story_title || <>More than hair.<br/><em>It's how you feel.</em></>}</h2><p>{settings.story_text || 'At Keriartistry Hairs, we believe great hair should feel as beautiful as it looks. From everyday elegance to statement-making moments, our collections are selected with quality, confidence and customer satisfaction at heart.'}</p><Link className="button button-dark" to="/shop">Explore Keriartistry <ArrowRight size={16}/></Link></div></section>
    <section className="quote-section"><span className="eyebrow">OUR PROMISE TO YOU</span><h2>“Quality Hair, Affordable Prices,<br/><em>Customer Satisfaction!</em>”</h2><span className="quote-mark">KERIARTISTRY HAIRS</span></section>
    <section className="newsletter wrap" id="contact"><div><span className="eyebrow">A LITTLE KERIARTISTRY IN YOUR INBOX</span><h2>Stay close to <em>the good hair.</em></h2><p>For new arrivals, hair care notes and collection updates.</p></div><a className="button button-dark" href="mailto:sales@keriartistry.com.ng?subject=Keep%20me%20updated">Get in touch <ArrowRight size={16}/></a></section>
    {settings.owner_corner_enabled !== 'false' && (settings.owner_name || settings.owner_image_url || settings.owner_bio) && <section className="owner-corner wrap" id="owners-corner"><div className="owner-corner-image">{settings.owner_image_url && <img src={settings.owner_image_url} alt={settings.owner_name || 'Keriartistry owner'}/>}</div><div className="owner-corner-copy"><span className="eyebrow">A NOTE FROM THE FOUNDER</span><h2>{settings.owner_corner_title || "The Owner's Corner"}</h2>{settings.owner_name && <h3>{settings.owner_name}</h3>}<p>{settings.owner_bio}</p>{settings.owner_signature && <span className="owner-signature">{settings.owner_signature}</span>}</div></section>}
  </>;
}
