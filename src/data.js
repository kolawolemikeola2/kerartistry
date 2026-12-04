export const products = [
  {
    id: 'vietnamese-super-double-drawn-bounce',
    name: 'Vietnamese Super Double Drawn Raw Donor Bounce',
    shortName: 'Raw Donor Bounce',
    category: 'Vietnamese Hair',
    price: 565000,
    length: '22 inches',
    weight: '350g',
    guarantee: '5+ years guaranteed',
    description: 'Premium Vietnamese super double drawn raw donor bounce hair, selected for fullness, movement and a beautiful finish.',
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85',
    tag: 'BESTSELLER',
    active: true
  },
  {
    id: 'vietnamese-layered-raw-donor-bounce',
    name: 'Vietnamese Super Double Drawn Layered Raw Donor Bounce',
    shortName: 'Layered Raw Donor Bounce',
    category: 'Vietnamese Hair',
    price: 495000,
    length: '20 inches',
    weight: '350g paired',
    closure: '5×5 closure',
    guarantee: 'Lifetime guaranteed',
    description: 'A beautifully layered Vietnamese raw donor bounce set, paired with a 5×5 closure for a complete look.',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1000&q=85',
    tag: 'PREMIUM',
    active: true
  },
  {
    id: 'raw-donor-straight-2x6-closure',
    name: 'Raw Donor Straight Hair with 2×6 Closure',
    shortName: 'Raw Donor Straight',
    category: 'Raw Donor Hair',
    price: 195000,
    length: '10 inches',
    weight: 'Please confirm',
    guarantee: 'Please confirm with our team',
    description: 'Raw donor straight hair paired with a 2×6 closure. Contact our team to confirm current availability and details.',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85',
    tag: 'NEW ARRIVAL',
    active: true
  }
];

export const categories = ['All Hair', 'Vietnamese Hair', 'Raw Donor Hair', 'Bone Straight', 'Brazilian Hair', 'European Hair', 'Peruvian Hair', 'Chinese Hair', 'Closures & Frontals'];
export const formatNaira = (amount) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount);
