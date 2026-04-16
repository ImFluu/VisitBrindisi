export const LANGUAGES = {
  IT: 'it',
  DE: 'de',
  FR: 'fr',
  ES: 'es',
  EN: 'en',
  ZH: 'zh',
  SQ: 'sq',
};

export const SERVICE_TYPES = {
  ATTRACTION: 'attraction',
  RESTAURANT: 'restaurant',
  BNB: 'bnb',
  EVENT: 'event',
};

export const PAYMENT_METHODS = {
  CREDIT_CARD: 'credit_card',
  BANK_ACCOUNT: 'bank_account',
  BANCOMAT_PAY: 'bancomat_pay',
};

export const PAYMENT_COST = 8; // ƒ'ª

export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',

  // User
  PROFILE: '/user/profile',
  UPDATE_PROFILE: '/user/update',
  CHANGE_PASSWORD: '/user/change-password',

  // Services
  ATTRACTIONS: '/attractions',
  RESTAURANTS: '/restaurants',
  BNB: '/bnb',
  SERVICES: '/services',

  // Bookings
  BOOKINGS: '/bookings',
  CREATE_BOOKING: '/bookings/create',
  CANCEL_BOOKING: '/bookings/cancel',

  // Payments
  PAYMENTS: '/payments',
  PAYMENT_METHODS: '/payments/methods',
  ADD_PAYMENT_METHOD: '/payments/methods/add',
};

export const MOCK_DATA = {
  ATTRACTIONS: [
    {
      id: 1,
      name: 'Castello Fittipaldi',
      type: 'attraction',
      address: 'Piazza Castello, 85010 Brindisi di Montagna PZ',
      location: 'Brindisi di Montagna PZ',
      description: 'Antico castello medievale con ricca storia',
      phone: '+39 0972 238 511',
      price: '10',
      latitude: 40.6077609,
      longitude: 15.9391058,
    },
    // {
    //   id: 2,
    //   name: 'Rovine del Castello Fittipaldi',
    //   location: 'Brindisi di Montagna PZ',
    //   description: 'Rovine del Castello Fittipaldi con vista panoramica',
    //   price: 8,
    //   type: SERVICE_TYPES.ATTRACTION,
    //   image: 'Rovine Castello',
    //   coordinates: { latitude: 40.6074308, longitude: 15.9392861 },
    //   availableSlots: ['09:00', '11:00', '15:00', '17:00'],
    // },
    // {
    //   id: 3,
    //   name: 'Piazzetta San Giacomo',
    //   location: 'Brindisi di Montagna PZ',
    //   description: 'Piazzetta storica nel cuore del borgo antico',
    //   price: 12,
    //   type: SERVICE_TYPES.ATTRACTION,
    //   image: 'museo',
    //   coordinates: { latitude: 40.6108548, longitude: 15.9407215 },
    //   availableSlots: ['10:00', '12:00', '14:00', '16:00'],
    // },
    // {
    //   id: 4,
    //   name: 'Convento dei Cappuccini',
    //   location: 'Brindisi di Montagna PZ',
    //   description: 'Antico convento con chiostro storico',
    //   price: 6,
    //   type: SERVICE_TYPES.ATTRACTION,
    //   image: 'convento',
    //   coordinates: { latitude: 40.6093561, longitude: 15.9373578 },
    //   availableSlots: ['09:00', '11:00', '15:00'],
    // },
    // {
    //   id: 5,
    //   name: 'Chiesa Rupestre',
    //   location: 'Brindisi di Montagna PZ',
    //   description: 'Chiesa scavata nella roccia',
    //   price: 7,
    //   type: SERVICE_TYPES.ATTRACTION,
    //   image: 'chiesa_rupestre',
    //   coordinates: { latitude: 40.6093561, longitude: 15.9373578 },
    //   availableSlots: ['10:00', '13:00', '16:00'],
    // },
  ],

  // RESTAURANTS: [
  //   {
  //     id: 1,
  //     name: 'Ristorante Osteria medioevale',
  //     location: 'Brindisi di Montagna PZ',
  //     description: 'Cucina tradizionale italiana',
  //     type: SERVICE_TYPES.RESTAURANT,
  //     image: 'osteria_medioevale',
  //     coordinates: { latitude: 40.6094843, longitude: 15.9393203 },
  //     menu: {
  //     },
  //     availableSlots: ['12:30', '13:30', '14:30', '20:30', '21:30'],
  //   },
  // ],

  // BNB: [
  //   {
  //     id: 1,
  //     name: 'B&B Il Picchio Parlante',
  //     location: 'Brindisi di Montagna PZ',
  //     description: 'Bed and breakfast accogliente nel centro storico',
  //     price: 60,
  //     type: SERVICE_TYPES.BNB,
  //     image: 'bnb_piccchio',
  //     coordinates: { latitude: 40.609919, longitude: 15.939903 },
  //     availableSlots: ['2024-01-15', '2024-01-16', '2024-01-17'],
  //   },
  //   {
  //     id: 2,
  //     name: 'Hotel Basilicata Al Volo',
  //     location: 'Brindisi di Montagna PZ',
  //     description: 'B&B con vista panoramica',
  //     price: 70,
  //     type: SERVICE_TYPES.BNB,
  //     image: 'bnb_cascata',
  //     coordinates: { latitude: 40.6094843, longitude: 15.9393203 },
  //     availableSlots: ['2024-01-15', '2024-01-18', '2024-01-19'],
  //   },
  // ],
};

export const VIDEO_BASE_URL = 'https://www.avalonexperience.com/visit-brindisi-videos';

export const VIDEO_POINTS = [
  {
    id: 1,
    isVisible: false,
    title: 'La Strada dei Sussurri',
    description: 'Ingresso storico con vista sulla valle.',
    video: { uri: `${VIDEO_BASE_URL}/strada-sussuri.mp4` },
  },
  {
    id: 2,
    isVisible: false,
    title: 'Anfiteatro',
    description: 'Antica scalinata che conduce al centro.',
    video: { uri: `${VIDEO_BASE_URL}/anfiteatro.mp4` },
  },
  {
    id: 3,
    isVisible: false,
    title: 'Convivio',
    description: 'Piccola piazza dove si raccontano leggende locali.',
    video: { uri: `${VIDEO_BASE_URL}/convivio.mp4` },
  },
  {
    id: 4,
    isVisible: false,
    title: 'Mangiatoia',
    description: 'Panorama sul castello e sulle colline circostanti.',
    video: { uri: `${VIDEO_BASE_URL}/mangiatoia.mp4` },
  },
  {
    id: 5,
    isVisible: false,
    title: 'La Porta del Castello',
    description: "Sorgente d'acqua fresca nel cuore del borgo.",
    video: { uri: `${VIDEO_BASE_URL}/porta-castello.mp4` },
  },
  {
    id: 6,
    isVisible: false,
    title: 'Sala Fittipaldi',
    description: 'Cortile interno silenzioso e suggestivo.',
    video: { uri: `${VIDEO_BASE_URL}/sala-fittipaldi.mp4` },
  },
  {
    id: 7,
    isVisible: false,
    title: 'La Torre',
    description: 'Stradina dove si affacciavano le botteghe artigiane.',
    // video: { uri: `${VIDEO_BASE_URL}/torre.mp4` },
    video: { uri: `https://www.youtube.com/watch?v=Y37PUir2VB4` },
  },
  {
    id: 8,
    isVisible: false,
    title: 'Il Ballatoio',
    description: 'Spazio verde illuminato da torce al calar del sole.',
    video: { uri: `${VIDEO_BASE_URL}/ballatoio.mp4` },
  },
];
