export const HERO_IMAGE = '/src/assets/images/hero_chorekde_table_1797708363776.jpg';

export const MENU_IMAGES = {
  breadPastrami: '/src/assets/images/dish_bread_pastrami_1797708365468.jpg',
  ribeyeGrill: '/src/assets/images/dish_ribeye_grill_1797708363381.jpg',
  ganjaBreakfast: '/src/assets/images/dish_ganja_breakfast_1797708364926.jpg',
  rigatoniTenderloin: '/src/assets/images/dish_rigatoni_tenderloin_1797708365494.jpg',
  rafHoneyCake: '/src/assets/images/dish_raf_honeycake_1797708365822.jpg',
  saladFresh: '/src/assets/images/cat_salad_fresh_1797708877796.jpg',
  soupTomYam: '/src/assets/images/cat_soup_tomyam_1797708879873.jpg',
  sandwichToast: '/src/assets/images/cat_sandwich_toast_1797708878477.jpg',
  coffeeEspresso: '/src/assets/images/cat_coffee_espresso_1797708878111.jpg',
  teaPot: '/src/assets/images/cat_tea_pot_1797708880604.jpg',
  cocktailsDrinks: '/src/assets/images/cat_cocktails_drinks_1797708879544.jpg',
  burgerFries: '/src/assets/images/dish_burger_fries_1797709180432.jpg',
  seabassFish: '/src/assets/images/dish_seabass_fish_1797709182228.jpg',
  khachapuriPizza: '/src/assets/images/dish_khachapuri_pizza_1797709181286.jpg',
  breakfastEggs: '/src/assets/images/dish_breakfast_eggs_1797709181528.jpg',
  icedCoffee: '/src/assets/images/dish_iced_coffee_1797709181454.jpg',
  waterJuice: '/src/assets/images/dish_water_juice_1797709181761.jpg',
  borschSoup: '/src/assets/images/dish_borsch_chicken_soup_1797709303099.jpg',
  skewersGrill: '/src/assets/images/dish_skewers_grill_1797709302363.jpg',
  tiramisuDessert: '/src/assets/images/dish_tiramisu_dessert_1797709303066.jpg',
  iceCreamSundae: '/src/assets/images/dish_ice_cream_sundae_1797709303316.jpg',
  tarragonLemonade: '/src/assets/images/dish_tarragon_lemonade_1797709303768.jpg',
  hotChocolate: '/src/assets/images/dish_hot_chocolate_1797709305553.jpg',
} as const;

export function formatPrice(price: number): string {
  return `${price.toFixed(2)} ₼`;
}

export function formatItemPrice(
  price: number,
  hasSizes?: boolean,
  sizes?: { price: number }[],
): string {
  if (hasSizes && sizes && sizes.length > 0) {
    const prices = sizes.map((s) => s.price).filter((p) => Number.isFinite(p) && p >= 0);
    if (prices.length > 0) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      if (Math.abs(max - min) < 0.005) {
        return formatPrice(min);
      }
      return `${min.toFixed(2)} – ${max.toFixed(2)} ₼`;
    }
  }
  return formatPrice(price);
}
