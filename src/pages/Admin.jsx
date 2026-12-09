import React, { useEffect, useMemo, useState } from 'react';
import { LogOut, Package, Image as ImageIcon, ShoppingBag, Star, Settings, Plus, Trash2, Save, RefreshCw, Upload } from 'lucide-react';

const EMAIL = 'sales@keriartistry.com.ng';
async function api(method, body) {
  const endpoint = '/.netlify/functions/admin-api' + (body?.action === 'delete-media' ? '/delete-media' : '') + (method === 'GET' && body?.table ? '?table=' + encodeURIComponent(body.table) : '');
  const response = await fetch(endpoint, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' || !body ? undefined : JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
const money = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(n || 0));
const parseSlides = value => { try { const data = JSON.parse(value || '[]'); return Array.isArray(data) ? data.filter(x => x?.url) : []; } catch { return []; } };
const managedStoragePath = url => { const marker = '/storage/v1/object/public/store-media/'; const index = String(url || '').indexOf(marker); if (index < 0) return ''; const path = decodeURIComponent(String(url).slice(index + marker.length)); return path.startsWith('admin/') ? path : ''; };

export default function Admin() {
  const [authed, setAuthed] = useState(false), [email, setEmail] = useState(EMAIL), [password, setPassword] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [tab, setTab] = useState('Products');
  const [products, setProducts] = useState([]), [orders, setOrders] = useState([]), [reviews, setReviews] = useState([]), [settings, setSettings] = useState({}), [edit, setEdit] = useState(null), [files, setFiles] = useState([]);
  const slides = useMemo(() => parseSlides(settings.story_slideshow_images), [settings.story_slideshow_images]);

  const load = async () => {
    const [p, o, r, s] = await Promise.all(['products', 'orders', 'reviews', 'store_settings'].map(table => api('GET', { table })));
    setProducts(p.data || []); setOrders(o.data || []); setReviews(r.data || []);
    setSettings(Object.fromEntries((s.data || []).map(row => [row.key, row.value])));
  };
  const login = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/.netlify/functions/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Login failed');
      setAuthed(true); setPassword(''); await load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const logout = async () => { await fetch('/.netlify/functions/admin-login', { method: 'DELETE' }); setAuthed(false); };
  useEffect(() => { if (authed) load().catch(e => setError(e.message)); }, [authed]);

  const upload = async file => {
    if (!file) throw new Error('Choose an image first.');
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error('Use a JPG, PNG, WebP or AVIF image.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Image must be 8MB or smaller.');
    const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
    const response = await fetch('/.netlify/functions/admin-api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: file.name, contentType: file.type, base64 }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Image upload failed'); return result;
  };
  const removeMedia = async path => { if (path) await api('POST', { action: 'delete-media', path }); };
  const saveSetting = async (key, value) => { await api('POST', { table: 'store_settings', data: { key, value: typeof value === 'string' ? value : JSON.stringify(value) } }); setSettings(current => ({ ...current, [key]: typeof value === 'string' ? value : JSON.stringify(value) })); };
  const setImageSetting = async (urlKey, pathKey, file) => {
    setBusy(true); setError(''); setNotice('');
    try {
      const uploaded = await upload(file);
      const previousPath = settings[pathKey] || managedStoragePath(settings[urlKey]);
      await saveSetting(urlKey, uploaded.url); await saveSetting(pathKey, uploaded.path);
      if (previousPath && previousPath !== uploaded.path) await removeMedia(previousPath);
      setNotice('Image updated successfully.');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const deleteImageSetting = async (urlKey, pathKey) => {
    if (!confirm('Remove this image from the website?')) return;
    setBusy(true); setError('');
    try { const path = settings[pathKey] || managedStoragePath(settings[urlKey]); await saveSetting(urlKey, ''); await saveSetting(pathKey, ''); if (path) await removeMedia(path); setNotice('Image removed.'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const saveProduct = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const uploaded = []; for (const file of files) uploaded.push(await upload(file));
      const data = { ...edit, price: Number(edit.price), stock_quantity: Number(edit.stock_quantity || 0) };
      delete data.id; delete data.product_images; delete data.categories;
      const result = edit.id ? await api('PATCH', { table: 'products', id: edit.id, data }) : await api('POST', { table: 'products', data });
      const id = edit.id || result.data.id;
      for (let i = 0; i < uploaded.length; i++) await api('POST', { table: 'product_images', data: { product_id: id, image_url: uploaded[i].url, alt_text: edit.name, sort_order: (edit.product_images?.length || 0) + i } });
      setEdit(null); setFiles([]); await load(); setNotice('Product saved.');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const deleteProductImage = async image => {
    if (!confirm('Delete this product image? It will also be removed from the product gallery.')) return;
    try { await api('DELETE', { table: 'product_images', id: image.id }); await load(); if (edit?.id) setEdit(current => ({ ...current, product_images: (current.product_images || []).filter(x => x.id !== image.id) })); }
    catch (e) { setError(e.message); }
  };
  const addStoryImages = async selectedFiles => {
    if (!selectedFiles?.length) return; setBusy(true); setError('');
    try { const next = [...slides]; for (const file of selectedFiles) { const item = await upload(file); next.push(item); } await saveSetting('story_slideshow_images', next); setNotice('Story slideshow updated. Images rotate every 3 seconds.'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const deleteStoryImage = async index => {
    if (!confirm('Remove this image from the story slideshow?')) return;
    const next = slides.filter((_, i) => i !== index); const removed = slides[index];
    try { await saveSetting('story_slideshow_images', next); const path = removed?.path || managedStoragePath(removed?.url); if (path) await removeMedia(path); setNotice('Story image removed.'); }
    catch (e) { setError(e.message); }
  };

  if (!authed) return <div className="admin-login page-shell"><form className="admin-panel" onSubmit={login}><p className="eyebrow">KERIARTISTRY HAIRS</p><h1>Administrator login</h1><p>Access is restricted to {EMAIL}.</p><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label>{error && <p role="alert" className="form-error">{error}</p>}<button disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button></form></div>;

  const nav = [['Products', Package], ['Homepage & Media', ImageIcon], ['Orders', ShoppingBag], ['Reviews', Star], ['Store Settings', Settings]];
  const imageManager = (label, urlKey, pathKey) => <div className="cms-image-field" key={urlKey}><div><strong>{label}</strong><p>Upload a replacement or remove the current image.</p></div>{settings[urlKey] && <img className="admin-preview" src={settings[urlKey]} alt={label} />}<div className="cms-image-actions"><label className="admin-upload"><Upload size={15}/> {settings[urlKey] ? 'Replace image' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) setImageSetting(urlKey, pathKey, file); e.target.value = ''; }} /></label>{settings[urlKey] && <button className="cms-danger" disabled={busy} onClick={() => deleteImageSetting(urlKey, pathKey)}><Trash2 size={14}/> Delete image</button>}</div></div>;

  return <div className="admin-shell"><aside className="admin-sidebar"><h2>KERIARTISTRY</h2><small>STORE ADMIN</small>{nav.map(([name, Icon]) => <button className={tab === name ? 'active' : ''} onClick={() => { setTab(name); setEdit(null); setError(''); }} key={name}><Icon size={17}/>{name}</button>)}<button onClick={logout}><LogOut size={17}/>Sign out</button></aside><main className="admin-main"><header><div><p className="eyebrow">CONTROL PANEL</p><h1>{tab}</h1></div><button onClick={() => load().catch(e => setError(e.message))}><RefreshCw size={16}/> Refresh</button></header>{error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="admin-notice">{notice}</p>}
    {tab === 'Products' && <section className="admin-panel"><div className="admin-toolbar"><h2>Product catalogue ({products.length})</h2><button onClick={() => { setEdit({ name: '', slug: '', short_name: '', description: '', price: '', length: '', weight: '', closure: '', guarantee: '', stock_quantity: 0, is_active: true, is_featured: false, product_images: [] }); setFiles([]); }}><Plus size={16}/> Add product</button></div>{edit && <form onSubmit={saveProduct} className="admin-form"><h3>{edit.id ? 'Edit product' : 'New product'}</h3>{[['name','Product name'],['slug','URL slug'],['short_name','Short name'],['price','Price (NGN)'],['length','Length'],['weight','Weight'],['closure','Closure'],['guarantee','Guarantee'],['stock_quantity','Stock quantity'],['tag','Product badge']].map(([key,label]) => <label key={key}>{label}<input required={key === 'name' || key === 'price'} type={key === 'price' || key === 'stock_quantity' ? 'number' : 'text'} value={edit[key] ?? ''} onChange={e => setEdit({ ...edit, [key]: e.target.value })}/></label>)}<label className="wide">Description<textarea value={edit.description || ''} onChange={e => setEdit({ ...edit, description: e.target.value })}/></label>{edit.id && <div className="wide"><strong>Current product images</strong><div className="admin-image-grid">{(edit.product_images || []).map(image => <div key={image.id}><img src={image.image_url} alt={image.alt_text || edit.name}/><button type="button" title="Delete image" onClick={() => deleteProductImage(image)}><Trash2 size={14}/></button></div>)}</div></div>}<label className="wide">Add product images<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => setFiles([...e.target.files])}/></label><label><input type="checkbox" checked={!!edit.is_active} onChange={e => setEdit({ ...edit, is_active: e.target.checked })}/> Published</label><label><input type="checkbox" checked={!!edit.is_featured} onChange={e => setEdit({ ...edit, is_featured: e.target.checked })}/> Featured</label><div className="wide"><button disabled={busy}><Save size={16}/> Save product</button> <button type="button" onClick={() => setEdit(null)}>Cancel</button></div></form>}<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.map(product => <tr key={product.id}><td>{product.name}<small>{product.slug}</small></td><td>{money(product.price)}</td><td>{product.stock_quantity}</td><td><button onClick={() => setEdit({ ...product, product_images: product.product_images || [] })}>Edit images / details</button> <button onClick={async () => { if (confirm('Delete this product?')) { await api('DELETE', { table: 'products', id: product.id }); await load(); } }}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div></section>}
    {tab === 'Homepage & Media' && <>
      <section className="admin-panel"><h2>Homepage content</h2>{[['hero_eyebrow','Hero eyebrow'],['hero_title','Hero headline'],['hero_subtitle','Hero subtitle'],['story_title','Story headline'],['story_text','Story text']].map(([key,label]) => <Setting key={key} label={label} value={settings[key] || ''} onSave={value => saveSetting(key,value)}/>)}{imageManager('Homepage hero image','hero_image_url','hero_image_path')}</section>
      <section className="admin-panel"><h2>Discover Our Story slideshow</h2><p className="cms-description">Add multiple images. The homepage automatically changes to the next image every 3 seconds.</p><label className="admin-upload"><Upload size={15}/> Add slideshow images<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={e => { addStoryImages([...e.target.files]); e.target.value = ''; }}/></label><div className="cms-slides-grid">{slides.map((slide,index) => <div key={`${slide.url}-${index}`}><img src={slide.url} alt={`Story slide ${index+1}`}/><span>Slide {index+1}</span><button className="cms-danger" onClick={() => deleteStoryImage(index)}><Trash2 size={14}/> Delete</button></div>)}</div>{slides.length === 0 && <p className="cms-empty">No slideshow images yet. Add two or more images to enable automatic rotation.</p>}</section>
      <section className="admin-panel"><h2>Owner’s Corner</h2><p className="cms-description">This section appears near the bottom of the homepage. The navigation link points directly to it.</p><Setting label="Section title" value={settings.owner_corner_title || "The Owner's Corner"} onSave={value => saveSetting('owner_corner_title',value)}/><Setting label="Owner's name" value={settings.owner_name || ''} onSave={value => saveSetting('owner_name',value)}/><Setting label="Owner's introduction / message" value={settings.owner_bio || ''} onSave={value => saveSetting('owner_bio',value)}/><Setting label="Signature or role (optional)" value={settings.owner_signature || ''} onSave={value => saveSetting('owner_signature',value)}/>{imageManager("Owner's profile image",'owner_image_url','owner_image_path')}<div className="cms-toggle-row"><label><input type="checkbox" checked={settings.owner_corner_enabled !== 'false'} onChange={e => saveSetting('owner_corner_enabled',String(e.target.checked))}/> Show Owner’s Corner on homepage</label></div></section>
    </>}
    {tab === 'Orders' && <section className="admin-panel"><h2>Customer orders</h2><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Customer</th><th>Total</th><th>Status</th><th>Update</th></tr></thead><tbody>{orders.map(order => <tr key={order.id}><td>{order.order_reference}</td><td>{order.customer_name}<small>{order.customer_phone}</small></td><td>{money(order.total)}</td><td>{order.status}</td><td><select value={order.status} onChange={async e => { await api('PATCH', { table: 'orders', id: order.id, data: { status: e.target.value } }); await load(); }}>{['pending_confirmation','confirmed','processing','shipped','delivered','cancelled'].map(status => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div></section>}
    {tab === 'Reviews' && <section className="admin-panel"><h2>Customer reviews</h2>{reviews.map(review => <article key={review.id} className="admin-review"><b>{review.customer_name} · {review.rating}/5</b><p>{review.review_text}</p><button onClick={async () => { await api('PATCH', { table: 'reviews', id: review.id, data: { is_approved: !review.is_approved } }); await load(); }}>{review.is_approved ? 'Unpublish' : 'Approve'}</button></article>)}</section>}
    {tab === 'Store Settings' && <section className="admin-panel"><h2>Store details</h2>{[['whatsapp_number','WhatsApp number'],['business_email','Business email'],['delivery_information','Delivery information'],['announcement_text','Announcement bar']].map(([key,label]) => <Setting key={key} label={label} value={settings[key] || ''} onSave={value => saveSetting(key,value)}/>)}</section>}
  </main></div>;
}
function Setting({ label, value, onSave }) { const [current,setCurrent] = useState(value); const [saving,setSaving] = useState(false); useEffect(() => setCurrent(value), [value]); return <div className="admin-setting-field"><label>{label}<textarea rows="2" value={current} onChange={e => setCurrent(e.target.value)}/></label><button disabled={saving} onClick={async () => { setSaving(true); try { await onSave(current); } finally { setSaving(false); } }}>Save</button></div>; }
