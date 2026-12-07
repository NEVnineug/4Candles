/**
 * Єдине джерело правди про магазин: контакти, графік, навігація.
 * Дані взято з 4candles.in.ua (сторінки «Контакти», «Корпоративні рішення», «Доставка і оплата»).
 */
export const site = {
  name: '4Candles',
  tagline: 'Все для свічковаріння',
  description:
    '4Candles — український магазин професійних матеріалів для свічок і дифузорів: соєвий віск, аромаолії CandleScience, ґноти, силіконові форми, тара, барвники та набори для створення свічок. Відправка щодня.',
  url: 'https://4candles.in.ua',
  phone: { display: '+380 (93) 335 60 93', href: 'tel:+380933356093' },
  corporatePhone: { display: '+38 (073) 109 43 15', href: 'tel:+380731094315' },
  email: '4candles.in.ua@gmail.com',
  instagram: { handle: '@4candles_ua', href: 'https://instagram.com/4candles_ua' },
  viber: { href: 'viber://chat?number=%2B380989455011', display: '+380 (98) 945 50 11' },
  address: {
    city: 'Київ',
    street: 'вул. Голосіївська, 7/1',
    full: 'м. Київ, вул. Голосіївська, 7/1',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Київ, вулиця Голосіївська, 7/1'),
    embedUrl: 'https://www.google.com/maps?output=embed&q=' + encodeURIComponent('Київ, вулиця Голосіївська, 7/1'),
  },
  schedule: [
    { days: 'Понеділок – Субота', short: 'Пн–Сб', hours: '10:00 – 18:00' },
    { days: 'Неділя', short: 'Нд', hours: '10:00 – 15:00' },
  ],
  /**
   * Куди надсилати замовлення та заявки. Залиште порожнім — і форма покаже
   * клієнту готове замовлення з кнопками «Надіслати в Viber / Instagram / Email».
   * Можна вказати будь-який endpoint, що приймає JSON POST (Formspree, Make, n8n, власний бекенд).
   */
  orderEndpoint: '',
  leadEndpoint: '',
} as const;

export const mainNav = [
  { label: 'Каталог', href: '/catalog/', mega: true },
  { label: 'Набори та подарунки', href: '/catalog/podarunky/' },
  { label: 'Академія', href: '/academy/' },
  { label: 'Для бізнесу', href: '/corporate/' },
  { label: 'Про нас', href: '/about/' },
  { label: 'Контакти', href: '/contacts/' },
];

export const buyerNav = [
  { label: 'Про нас', href: '/about/' },
  { label: 'Доставка і оплата', href: '/delivery/' },
  { label: 'Обмін та повернення', href: '/returns/' },
  { label: 'Договір публічної оферти', href: '/oferta/' },
  { label: 'Контакти', href: '/contacts/' },
];

export const promises = [
  { icon: 'truck', title: 'Відправка щодня', text: 'Протягом 24 годин після оплати' },
  { icon: 'shield', title: 'Сертифікована продукція', text: 'Кожна партія проходить контроль якості' },
  { icon: 'return', title: '14 днів на повернення', text: 'Згідно із Законом про захист прав споживачів' },
  { icon: 'store', title: 'Самовивіз у Києві', text: 'вул. Голосіївська, 7/1' },
] as const;
