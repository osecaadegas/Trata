export const CONTACT_EMAIL = 'geral.trata@gmail.com';
export const CONTACT_EMAIL_LINK = `mailto:${CONTACT_EMAIL}`;
export const SHOP_ADDRESS = 'Rua 1.º de Janeiro, n.º 2, 4700-112 Ferreiros, Braga';
const SHOP_MAP_COORDINATES = '41.5350569,-8.4411196';
export const SHOP_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP_MAP_COORDINATES)}`;
export const SHOP_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(SHOP_MAP_COORDINATES)}`;
export const SHOP_MAP_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(SHOP_MAP_COORDINATES)}&z=18&output=embed`;
