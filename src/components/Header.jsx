import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useCartStore } from '../store/cartStore';
import { useStorefrontData } from '../lib/storefront';

export default function Header() {
  const [open, setOpen] = useState(false);
  const count = useCartStore((s) => s.getCount());
  const { settings } = useStorefrontData();
  const nav = <><NavLink to="/shop" onClick={() => setOpen(false)}>Shop all</NavLink><a href="/#collections" onClick={() => setOpen(false)}>Collections</a><a href="/#story" onClick={() => setOpen(false)}>Our story</a><a href="/#owners-corner" onClick={() => setOpen(false)}>Owner’s corner</a><a href="/#contact" onClick={() => setOpen(false)}>Contact</a></>;
  return <header className="site-header">
    <div className="announcement">{settings.announcement_text || "COMPLIMENTARY STYLE ADVICE · DELIVERY ACROSS NIGERIA"}</div>
    <div className="header-main wrap">
      <button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button>
      <Link className="brand" to="/"><span>KERIARTISTRY</span><small>H A I R S</small></Link>
      <nav className="desktop-nav">{nav}</nav>
      <div className="header-actions"><button className="icon-button search-action" aria-label="Search"><Search/></button><Link className="icon-button bag-action" to="/cart" aria-label="Shopping bag"><ShoppingBag/>{count > 0 && <span className="bag-count">{count}</span>}</Link></div>
    </div>
    {open && <nav className="mobile-nav">{nav}</nav>}
  </header>;
}
