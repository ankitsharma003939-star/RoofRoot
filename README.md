# RoofRoot

RoofRoot is a frontend demo for a property marketplace. People can browse sample homes for rent or sale, sort by price, save favourites, request a viewing, and post a property as a landlord. A demo sign-in lets a visitor choose a renter or landlord role; it is not a real account system.

## Run the website

Only the React frontend is needed for RoofRoot. It does not need MongoDB.

```sh
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Sample listings and demo behavior

- Sample homes are defined in `frontend/src/App.jsx`.
- Demo sign-in, landlord listings, saved homes, and viewing requests are stored in the browser's local storage on this device.
- Viewing requests are not sent to a landlord. This prototype has no server or database connection.
- Property images are sample photos and do not represent the listed addresses.

Demo sign-in accounts:

- Renter: `renter@roofroot.in` / `roofroot123`
- Landlord: `landlord@roofroot.in` / `roofroot123`

These demo credentials are checked in the frontend and are not suitable for real account security.

## Project folders

- `frontend/src/App.jsx` contains the RoofRoot interface and sample property data.
- `frontend/src/style.css` contains the responsive page styling.
- `frontend/src/main.jsx` starts the React app.
- `backend/` is included for completeness but is the old FoodieWe food marketplace API. RoofRoot does not use it; it does not support property listings.
