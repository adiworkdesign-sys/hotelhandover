const p = (name: string) => `/photos/${name}.jpg`;

export const HOTEL_PHOTOS: Record<string, string> = {
  hotelLayar:    p('hotelLayar'),
  hotelAlaya:    p('hotelAlaya'),
  hotelKuta:     p('hotelKuta'),
  hotelSanur:    p('hotelSanur'),
  hotelNusaDua:  p('hotelNusaDua'),
  hotelCanggu:   p('hotelCanggu'),

  promoLayar:    p('promoLayar'),
  promoAlaya:    p('promoAlaya'),
  promoNusaDua:  p('promoNusaDua'),
  promoSanur:    p('promoSanur'),

  galleryMain:       p('galleryMain'),
  galleryPool:       p('galleryPool'),
  galleryRoom:       p('galleryRoom'),
  galleryGarden:     p('galleryGarden'),
  galleryRestaurant: p('galleryRestaurant'),

  roomDeluxe:    p('roomDeluxe'),
  roomSuperior:  p('roomSuperior'),
  roomSuite:     p('roomSuite'),

  destBali:              p('destBali'),
  destJakarta:           p('destJakarta'),
  destYogya:             p('destYogya'),
  destBandung:           p('destBandung'),
  destBandungGedungSate: p('destBandungGedungSate'),
  destLombok:            p('destLombok'),
  destSurabaya:          p('destSurabaya'),

  heroBg:    p('heroBg'),
  destTokyo: p('destTokyo'),
};
