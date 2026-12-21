import { getCollection } from 'astro:content';
import settings from '../../data/settings.json';

// Price list used by the PHP checkout to price orders on the server (never trusts prices from the browser).
export async function GET() {
  const menu = await getCollection('menu');
  const coffee = await getCollection('coffee');
  const body = {
    currency: 'KES',
    orderingOpen: settings.orderingOpen,
    deliveryFee: settings.deliveryFeeKES,
    menu: Object.fromEntries(menu.map((m) => [m.id, { name: m.data.title, price: m.data.price, available: m.data.available }])),
    coffee: Object.fromEntries(coffee.map((c) => [c.id, {
      name: `${c.data.origin} coffee`,
      available: c.data.available,
      sizes: Object.fromEntries(c.data.sizes.map((s) => [s.label, s.price])),
      grinds: c.data.grinds,
    }])),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
}
