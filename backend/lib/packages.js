/**
 * Single source of truth for what a trip costs.
 *
 * The browser gets these over /api/packages and renders them, but the price
 * used to charge a card is ALWAYS read from this file server-side. A client
 * that posts {"price": 1} simply gets ignored. This is the difference between
 * a demo and something you'd actually deploy.
 */

export const ADVANCE_RATE = 0.25; // 25% payable up front

export const PACKAGES = [
  {
    id: 'darjeeling-heritage',
    name: 'Darjeeling Heritage Trail',
    icon: '🍃',
    duration: '4D / 3N',
    elevation: '2,050m',
    price: 8999, // rupees, per person
    desc: "Tiger Hill sunrise over Kanchenjunga, a ride on the toy train, a working tea estate, and the Batasia loop war memorial.",
  },
  {
    id: 'dooars-wildlife',
    name: 'Dooars Wildlife Circuit',
    icon: '🐾',
    duration: '3D / 2N',
    elevation: '180m',
    price: 7499,
    desc: "Jeep safaris through Gorumara and Chapramari, a riverside evening at Murti, and a chance at spotting the one-horned rhino.",
  },
  {
    id: 'kalimpong-lava-lolegaon',
    name: 'Kalimpong – Lava – Lolegaon',
    icon: '⛩️',
    duration: '5D / 4N',
    elevation: '1,675m',
    price: 10499,
    desc: "Hillside monasteries, the Delo viewpoint, the Rishi Bridge skywalk through Lolegaon's canopy, and an orchid nursery visit.",
  },
  {
    id: 'kanchenjunga-trek',
    name: 'Sandakphu–Phalut Trek',
    icon: '🏔️',
    duration: '7D / 6N',
    elevation: '3,636m',
    price: 15999,
    desc: "The trail with a view of four of the world's five highest peaks at once, camping en route, best walked October to May.",
  },
];

export const findPackage = (id) => PACKAGES.find((p) => p.id === id) || null;

/** Money is handled in paise (integers). Never float-multiply currency. */
export const toPaise = (rupees) => Math.round(rupees * 100);

export function quote(pkg, travelers) {
  const pricePerPerson = toPaise(pkg.price);
  const total = pricePerPerson * travelers;
  const advance = Math.round(total * ADVANCE_RATE);
  return { pricePerPerson, total, advance };
}
