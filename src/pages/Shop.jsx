
import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useStorefrontData } from '../lib/storefront';

export default function Shop() {
  const { products, categories, loaded } = useStorefrontData();

  const [params] = useSearchParams();
  const [category, setCategory] = useState(
    params.get('category') || 'All Hair'
  );
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === 'All Hair' || product.category === category;

      const matchesSearch =
        `${product.name} ${product.category}`
          .toLowerCase()
          .includes(query.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, category, query]);

  // Wait for Supabase before showing products.
  // This prevents old fallback images from flashing first.
  if (!loaded) {
    return (
      <div className="page-shell wrap">
        <div className="page-intro">
          <span className="eyebrow">THE FULL COLLECTION</span>
          <h1>Find your <em>perfect hair.</em></h1>
          <p>Loading our carefully selected collection...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell wrap">
      <div className="page-intro">
        <span className="eyebrow">THE FULL COLLECTION</span>
        <h1>
          Find your <em>perfect hair.</em>
        </h1>
        <p>
          Explore carefully selected human hair for every style
          and every occasion.
        </p>
      </div>

      <div className="shop-toolbar">
        <div className="filter-pills">
          {categories.map((item) => (
            <button
              key={item}
              className={
                category === item
                  ? 'filter-pill active'
                  : 'filter-pill'
              }
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <input
          className="search-input"
          placeholder="Search the collection"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <p className="results-count">
        {filtered.length}{' '}
        {filtered.length === 1 ? 'piece' : 'pieces'} in the collection
      </p>

      {filtered.length > 0 ? (
        <div className="product-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          No products found. Try another search or collection.
        </div>
      )}
    </div>
  );
}




// import React from 'react';
// import { useMemo, useState } from 'react';
// import { useSearchParams } from 'react-router-dom';
// import ProductCard from '../components/ProductCard';
// import { useStorefrontData } from '../lib/storefront';
// export default function Shop() { const { products, categories } = useStorefrontData(); const [params] = useSearchParams(); const [category,setCategory]=useState(params.get('category') || 'All Hair'); const [query,setQuery]=useState(''); const filtered=useMemo(()=>products.filter(p=>(category==='All Hair'||p.category===category)&&`${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase())),[category,query]); return <div className="page-shell wrap"><div className="page-intro"><span className="eyebrow">THE FULL COLLECTION</span><h1>Find your <em>perfect hair.</em></h1><p>Explore carefully selected human hair for every style and every occasion.</p></div><div className="shop-toolbar"><div className="filter-pills">{categories.map(c=><button key={c} className={category===c?'filter-pill active':'filter-pill'} onClick={()=>setCategory(c)}>{c}</button>)}</div><input className="search-input" placeholder="Search the collection" value={query} onChange={e=>setQuery(e.target.value)}/></div><p className="results-count">{filtered.length} {filtered.length===1?'piece':'pieces'} in the collection</p>{filtered.length?<div className="product-grid">{filtered.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="empty-state">No products found. Try another search or collection.</div>}</div>; }
