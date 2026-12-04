import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus } from 'lucide-react';
import { formatNaira } from '../data';
import { useCartStore } from '../store/cartStore';
export default function ProductCard({ product }) {
  const addItem = useCartStore((s) => s.addItem);
  return <article className="product-card"><Link to={`/product/${product.id}`} className="product-image"><img src={product.image} alt={product.name}/>{product.tag && <span className="product-tag">{product.tag}</span>}<span className="product-open"><ArrowUpRight size={17}/></span></Link><div className="product-info"><div><span className="eyebrow">{product.category}</span><Link to={`/product/${product.id}`}><h3>{product.shortName}</h3></Link><p className="product-meta">{product.length} {product.weight ? `· ${product.weight}` : ''}</p></div><div className="product-buy"><strong>{formatNaira(product.price)}</strong><button className="add-button" onClick={() => addItem(product)} aria-label={`Add ${product.name} to bag`}><Plus size={18}/></button></div></div></article>;
}
