const bcrypt = require('bcryptjs');

const meals = [
  { name: 'Masala Dosa', previousName: 'Masala Dosa Breakfast', description: 'Crispy dosa with potato masala and coconut chutney.', price: 90, location: 'Vaishali Nagar, Jaipur', image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80' },
  { name: 'Paneer Thali', previousName: 'Homestyle Paneer Thali', description: 'Paneer curry, rice, roti, salad, and a little sweet.', price: 160, location: 'C-Scheme, Jaipur', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80' },
  { name: 'Fruit Bowl', previousName: 'Fresh Fruit Bowl', description: 'A chilled mix of seasonal fruit, cut fresh today.', price: 75, location: 'Malviya Nagar, Jaipur', image: 'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=900&q=80' },
  { name: 'Chai and Samosa', previousName: 'Chai and Samosa Snack Box', description: 'Two vegetable samosas with a cup of masala chai.', price: 65, location: 'Bani Park, Jaipur', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80' },
  { name: 'Dal and Rice', previousName: 'Evening Dal and Rice Box', description: 'A comforting dal, rice, and roti meal, offered at a lower price near the end of the day.', price: 55, location: 'C-Scheme, Jaipur', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80' },
];

// Keep the demo account and Jaipur dishes ready whenever the dev server starts.
async function ensureSampleData(User, Food) {
  const demoUser = await User.findOneAndUpdate(
    { email: 'demo@foodiewe.in' },
    { $set: { name: 'Foodie Neighbour', role: 'customer', password: await bcrypt.hash('foodie123', 10) } },
    { upsert: true, new: true }
  );

  const sampleSeller = await User.findOneAndUpdate(
    { email: 'restaurant@foodiewe.in' },
    { $set: {
      name: 'Neighbourhood Kitchen',
      role: 'restaurant',
      password: await bcrypt.hash('restaurant123', 10),
    } },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'admin@foodiewe.in' },
    { $set: { name: 'foodieWe Admin', role: 'admin', password: await bcrypt.hash('admin123', 10) } },
    { upsert: true, new: true }
  );

  for (const meal of meals) {
    const { previousName, ...mealData } = meal;
    await Food.updateOne(
      { name: { $in: [meal.name, previousName].filter(Boolean) } },
      { $set: { ...mealData, seller: sampleSeller._id, sellerName: 'Neighbourhood Kitchen', available: true } },
      { upsert: true }
    );
  }
}

module.exports = ensureSampleData;
