import { supabase, isSupabaseConfigured } from '../lib/supabase';

const makeReference = () => `KER-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export async function createOrderAndOpenWhatsApp({ customer, items, subtotal }) {
  if (!items.length) throw new Error('Your cart is empty.');
  const orderReference = makeReference();
  const orderPayload = {
    order_reference: orderReference,
    customer_name: customer.name.trim(),
    customer_phone: customer.phone.trim(),
    customer_email: customer.email?.trim() || null,
    delivery_address: customer.address.trim(),
    delivery_state: customer.state,
    delivery_note: customer.note?.trim() || null,
    items: items.map(({ id, name, price, quantity, length }) => ({ product_id: id, name, unit_price: price, quantity, length })),
    subtotal,
    total: subtotal,
    status: 'pending_confirmation',
    payment_method: 'whatsapp'
  };

  // Orders are persisted first when Supabase is configured. Never silently claim
  // an order was saved if the database request fails.
  if (isSupabaseConfigured) {
    const { error } = await supabase.rpc('create_store_order', {
      p_order_reference: orderPayload.order_reference,
      p_customer_name: orderPayload.customer_name,
      p_customer_phone: orderPayload.customer_phone,
      p_customer_email: orderPayload.customer_email,
      p_delivery_address: orderPayload.delivery_address,
      p_delivery_state: orderPayload.delivery_state,
      p_delivery_note: orderPayload.delivery_note,
      p_items: orderPayload.items,
      p_subtotal: orderPayload.subtotal
    });
    if (error) throw new Error(`We couldn't save your order yet: ${error.message}`);
  } else {
    throw new Error('The store database is not connected yet. Configure Supabase before accepting orders.');
  }

  const lines = items.map((item) => `• ${item.name}\n  ${item.length || ''} × ${item.quantity} — ₦${(item.price * item.quantity).toLocaleString('en-NG')}`).join('\n\n');
  const message = [
    'Hello Keriartistry Hairs! I would like to place an order.',
    '', `ORDER REFERENCE: ${orderReference}`, '', 'ORDER DETAILS', lines, '',
    `Subtotal: ₦${subtotal.toLocaleString('en-NG')}`,
    'Delivery fee: To be confirmed',
    `TOTAL: ₦${subtotal.toLocaleString('en-NG')} (excluding delivery)`, '',
    'CUSTOMER DETAILS', `Name: ${customer.name}`, `Phone: ${customer.phone}`,
    `Email: ${customer.email || 'Not provided'}`, `Delivery address: ${customer.address}`,
    `State: ${customer.state}`, `Note: ${customer.note || 'None'}`,
    '', 'Please confirm availability, delivery fee and payment instructions. Thank you.'
  ].join('\n');
  const { data: whatsappSetting } = await supabase
    .from('store_settings')
    .select('value')
    .eq('key', 'whatsapp_number')
    .maybeSingle();
  const number = (whatsappSetting?.value || import.meta.env.VITE_WHATSAPP_NUMBER || '2348068121400').replace(/\D/g, '');
  window.location.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  return orderReference;
}
