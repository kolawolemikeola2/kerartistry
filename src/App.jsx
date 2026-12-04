import React from 'react';
import { Routes, Route } from 'react-router-dom';
import StoreLayout from './layouts/StoreLayout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import TrackOrder from './pages/TrackOrder';
import Admin from './pages/Admin';
function NotFound(){return <div className="page-shell wrap empty-state"><h1>Page not found</h1><a href="/">Return home</a></div>}
export default function App(){return <Routes><Route element={<StoreLayout/>}><Route path="/" element={<Home/>}/><Route path="/shop" element={<Shop/>}/><Route path="/product/:id" element={<Product/>}/><Route path="/cart" element={<Cart/>}/><Route path="/checkout" element={<Checkout/>}/><Route path="/track-order" element={<TrackOrder/>}/></Route><Route path="/admin" element={<Admin/>}/><Route path="*" element={<NotFound/>}/></Routes>}
