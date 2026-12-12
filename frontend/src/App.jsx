import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bath, BedDouble, Check, Heart, Home, LogIn, MapPin, Plus, Ruler, X } from 'lucide-react';

const LISTINGS_KEY = 'roofroot_listings';
const SAVED_KEY = 'roofroot_saved';
const REQUESTS_KEY = 'roofroot_viewing_requests';
const SESSION_KEY = 'roofroot_demo_user';
const LEGACY_KEYS = { roofroot_listings: 'homewe_listings', roofroot_saved: 'homewe_saved', roofroot_viewing_requests: 'homewe_viewing_requests', roofroot_demo_user: 'homewe_demo_user' };
const demoAccounts = [
  { name: 'Renter Demo', role: 'renter', email: 'renter@roofroot.in', password: 'roofroot123' },
  { name: 'Landlord Demo', role: 'landlord', email: 'landlord@roofroot.in', password: 'roofroot123' },
];
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

// Frontend demo listings. They are included here and do not require a database.
const sampleListings = [
  { id: 'sample-1', mode: 'rent', type: 'Apartment', title: 'Bright 2 BHK with a balcony', location: 'Indiranagar, Bengaluru', city: 'Bengaluru', price: 36000, beds: 2, baths: 2, area: 1180, furnished: 'Semi-furnished', image: 'https://images.unsplash.com/photo-1789353527502-929a999695ac?auto=format&fit=crop&w=1200&q=85', description: 'A bright, airy apartment close to parks, cafés, and the metro. Includes a balcony, lift access, and covered parking.' },
  { id: 'sample-2', mode: 'buy', type: 'House', title: 'Family home with a garden', location: 'Whitefield, Bengaluru', city: 'Bengaluru', price: 18500000, beds: 3, baths: 3, area: 2140, furnished: 'Unfurnished', image: 'https://images.unsplash.com/photo-1781269986378-a2f366df4d0f?auto=format&fit=crop&w=1200&q=85', description: 'A welcoming family home with a private garden, generous living space, and room to grow.' },
  { id: 'sample-3', mode: 'rent', type: 'Apartment', title: 'Quiet 1 BHK near the metro', location: 'Baner, Pune', city: 'Pune', price: 22000, beds: 1, baths: 1, area: 720, furnished: 'Furnished', image: 'https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=1200&q=85', description: 'A neat, furnished apartment on a calm residential street, with easy access to shops and public transport.' },
  { id: 'sample-4', mode: 'buy', type: 'Villa', title: 'Modern 4 BHK with a sunroom', location: 'Vaishali Nagar, Jaipur', city: 'Jaipur', price: 24500000, beds: 4, baths: 4, area: 2860, furnished: 'Semi-furnished', image: 'https://images.unsplash.com/photo-1761158497156-c8f202a07b42?auto=format&fit=crop&w=1200&q=85', description: 'A spacious modern villa with large windows, a sunny reading room, and a private terrace.' },
  { id: 'sample-5', mode: 'rent', type: 'Apartment', title: 'Bright 2 BHK apartment near the park', location: 'Kothrud, Pune', city: 'Pune', price: 28000, beds: 2, baths: 2, area: 1020, furnished: 'Unfurnished', image: 'https://images.unsplash.com/photo-1777827839320-642893c1c2ab?auto=format&fit=crop&w=1200&q=85', description: 'A comfortable apartment in a leafy neighbourhood, with a practical layout and nearby green space.' },
  { id: 'sample-6', mode: 'buy', type: 'Apartment', title: 'Sunny 3 BHK in a secure community', location: 'Powai, Mumbai', city: 'Mumbai', price: 32500000, beds: 3, baths: 3, area: 1560, furnished: 'Furnished', image: 'https://images.unsplash.com/photo-1781512436292-f2687f67f605?auto=format&fit=crop&w=1200&q=85', description: 'A move-in-ready apartment with natural light, shared amenities, and convenient access to local shops.' },
  { id: 'sample-7', mode: 'rent', type: 'Apartment', title: 'Furnished 2 BHK with open living space', location: 'Hitech City, Hyderabad', city: 'Hyderabad', price: 31000, beds: 2, baths: 2, area: 1100, furnished: 'Furnished', image: 'https://images.unsplash.com/photo-1778731660315-698ade8a0bd0?auto=format&fit=crop&w=1200&q=85', description: 'A bright open-plan home with a comfortable living and dining area, close to offices and everyday shops.' },
  { id: 'sample-8', mode: 'buy', type: 'House', title: 'Independent home with a leafy garden', location: 'Satellite, Ahmedabad', city: 'Ahmedabad', price: 21500000, beds: 3, baths: 3, area: 2300, furnished: 'Semi-furnished', image: 'https://images.unsplash.com/photo-1759355787286-f1c5fd456a0d?auto=format&fit=crop&w=1200&q=85', description: 'A standalone family home with a private garden, gated entry, and spacious indoor living areas.' },
  { id: 'sample-9', mode: 'buy', type: 'Apartment', title: 'Modern 2 BHK with a wide balcony', location: 'OMR, Chennai', city: 'Chennai', price: 12800000, beds: 2, baths: 2, area: 1240, furnished: 'Semi-furnished', image: 'https://images.unsplash.com/photo-1788345950963-449a339456d9?auto=format&fit=crop&w=1200&q=85', description: 'A contemporary apartment in a residential community, with a wide balcony and good natural light.' },
];

function loadLocal(key, fallback) {
  try {
    let stored = localStorage.getItem(key);
    if (stored === null && LEGACY_KEYS[key]) {
      stored = localStorage.getItem(LEGACY_KEYS[key]);
      if (stored !== null) localStorage.setItem(key, stored);
    }
    const value = JSON.parse(stored);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function loadListings() {
  const saved = loadLocal(LISTINGS_KEY, []);
  const landlordPosts = saved.filter((listing) => !String(listing.id).startsWith('sample-'));
  return [...sampleListings, ...landlordPosts];
}

function formatPrice(listing) {
  const amount = rupees.format(listing.price);
  return listing.mode === 'rent' ? `${amount}/ month` : amount;
}

function App() {
  const [listings, setListings] = useState(loadListings);
  const [saved, setSaved] = useState(() => loadLocal(SAVED_KEY, []));
  const [mode, setMode] = useState('rent');
  const [sort, setSort] = useState('recommended');
  const [showListForm, setShowListForm] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [notice, setNotice] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const [user, setUser] = useState(() => loadLocal(SESSION_KEY, null));
  const [showLogin, setShowLogin] = useState(false);
  const [loginFields, setLoginFields] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [listAfterLogin, setListAfterLogin] = useState(false);

  const visibleListings = useMemo(() => {
    const matches = listings.filter((listing) => listing.mode === mode);
    if (sort === 'price-low') return [...matches].sort((a, b) => a.price - b.price);
    if (sort === 'price-high') return [...matches].sort((a, b) => b.price - a.price);
    return matches;
  }, [listings, mode, sort]);

  function toggleSaved(id) {
    setSaved((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
  }

  function addListing(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const nextListing = {
      id: `home-${Date.now()}`,
      mode: values.mode,
      type: values.type,
      title: values.title.trim(),
      location: values.location.trim(),
      city: values.location.split(',').at(-1).trim(),
      price: Number(values.price),
      beds: Number(values.beds),
      baths: Number(values.baths),
      area: Number(values.area),
      furnished: values.furnished,
      image: values.image.trim() || sampleListings[0].image,
      description: values.description.trim() || 'Contact the landlord for more details about this home.',
      landlord: values.landlord.trim(),
    };
    setListings((current) => {
      const next = [nextListing, ...current];
      localStorage.setItem(LISTINGS_KEY, JSON.stringify(next));
      return next;
    });
    setMode(nextListing.mode);
    setShowListForm(false);
    setNotice('Your property has been added to this browser demo.');
    window.setTimeout(() => setNotice(''), 4500);
  }

  function sendViewingRequest(event) {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(event.currentTarget).entries());
    const requests = loadLocal(REQUESTS_KEY, []);
    localStorage.setItem(REQUESTS_KEY, JSON.stringify([{ ...details, listingId: selectedListing.id, createdAt: new Date().toISOString() }, ...requests]));
    setRequestSent(true);
  }

  function chooseMode(nextMode) {
    setMode(nextMode);
    document.getElementById('homes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openListingForm() {
    if (user?.role !== 'landlord') {
      setListAfterLogin(true);
      setLoginError('');
      setShowLogin(true);
      return;
    }
    setShowListForm(true);
  }

  function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const account = demoAccounts.find((demo) => demo.email === email && demo.password === password);
    if (!account) {
      setLoginError('Those details don’t match. Choose one of the demo accounts below.');
      return;
    }
    const nextUser = { name: account.name, email: account.email, role: account.role };
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setShowLogin(false);
    if (account.role === 'landlord' && listAfterLogin) setShowListForm(true);
    setListAfterLogin(false);
    setLoginError('');
    setNotice(`Signed in with the ${nextUser.role} demo account.`);
    window.setTimeout(() => setNotice(''), 4500);
  }

  function fillDemo(account) {
    setLoginFields({ email: account.email, password: account.password });
    setLoginError('');
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setNotice('You have signed out.');
    window.setTimeout(() => setNotice(''), 3500);
  }

  return <div className="site-shell">
    <header className="topbar wrap">
      <a href="#top" className="brand" aria-label="RoofRoot home"><span className="brand-mark"><Home size={20} strokeWidth={2.2} /></span><span>Roof<span className="brand-light">Root</span><small>RENT · BUY · FIND HOME</small></span></a>
      <div className="header-actions">{user ? <><span className="signed-in-as">{user.name}</span><button className="text-button" onClick={signOut}>Log out</button></> : <button className="button button-login" onClick={() => { setLoginError(''); setListAfterLogin(false); setShowLogin(true); }}><LogIn size={16} /> Log in</button>}<button className="button button-outline header-list" onClick={openListingForm}><Plus size={16} /> List your property</button></div>
    </header>

    <main id="top">
      <section className="hero wrap">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> A BETTER WAY TO FIND HOME</span>
          <h1>A home that<br />feels like <em>yours.</em></h1>
          <p>Explore homes to rent or buy, connect directly with landlords, and find the right next step for you.</p>
          <div className="hero-buttons"><button className="button button-dark" onClick={() => chooseMode('rent')}>Find a rental <ArrowRight size={17} /></button><button className="button button-soft" onClick={() => chooseMode('buy')}>Explore homes to buy</button></div>
          <div className="hero-note"><span className="note-icon"><Check size={15} /></span> Clear listings. Helpful details. More choice.</div>
        </div>
        <div className="hero-visual"><img src="https://images.unsplash.com/photo-1789353527502-929a999695ac?auto=format&fit=crop&w=1400&q=90" alt="A bright, welcoming apartment living room" /><div className="visual-label"><span className="visual-label-icon"><Home size={17} /></span><span><b>A place for your next chapter</b><small>Homes to rent and buy</small></span></div><span className="visual-sparkle">✳</span></div>
      </section>

      <section id="homes" className="homes-section wrap">
        <div className="section-head"><div><span className="eyebrow"><span className="eyebrow-dot" /> HANDPICKED FOR YOU</span><h2>Homes worth <em>coming home to.</em></h2><p>Browse sample listings and switch between homes for rent and homes for sale.</p></div><label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
        <div className="listing-toolbar"><div className="listing-tabs"><button className={mode === 'rent' ? 'active' : ''} onClick={() => setMode('rent')}>For rent</button><button className={mode === 'buy' ? 'active' : ''} onClick={() => setMode('buy')}>For sale</button></div><span className="result-count">{visibleListings.length} {visibleListings.length === 1 ? 'home' : 'homes'} available</span></div>
        {visibleListings.length ? <div className="property-grid">{visibleListings.map((listing) => <PropertyCard key={listing.id} listing={listing} isSaved={saved.includes(listing.id)} onSave={() => toggleSaved(listing.id)} onOpen={() => { setSelectedListing(listing); setRequestSent(false); }} />)}</div> : <div className="empty-state"><span>⌂</span><h3>No homes listed yet</h3><p>Switch between rent and sale listings or check back later.</p></div>}
      </section>

      <section id="how-it-works" className="how-section"><div className="wrap"><div className="how-heading"><span className="eyebrow"><span className="eyebrow-dot" /> SIMPLE FROM THE START</span><h2>A smoother way to<br /><em>make your move.</em></h2><p>Find a home, learn about the space, and reach out to the person listing it.</p></div><div className="steps"><div><span className="step-num">01 / EXPLORE</span><h3>Browse your options</h3><p>Search by area, compare homes, and switch between renting and buying.</p></div><div><span className="step-num">02 / GET THE DETAILS</span><h3>See what matters</h3><p>Check the price, size, rooms, and description before you decide to reach out.</p></div><div><span className="step-num">03 / CONNECT</span><h3>Contact the landlord</h3><p>Send a viewing request for a home that feels right for your next chapter.</p></div></div><button className="button button-dark how-cta" onClick={openListingForm}>Have a property to share? <span>List it here</span> <ArrowRight size={17} /></button></div></section>
    </main>

    <footer className="footer wrap"><a href="#top" className="brand"><span className="brand-mark"><Home size={18} /></span><span>Roof<span className="brand-light">Root</span><small>RENT · BUY · FIND HOME</small></span></a><span>Good homes make room for what matters.</span><span className="footer-city"><MapPin size={14} /> India</span></footer>

    {notice && <div className="toast" role="status"><Check size={17} /> {notice}</div>}

    {showLogin && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowLogin(false)}><section className="modal login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title"><button className="modal-close" onClick={() => setShowLogin(false)} aria-label="Close"><X size={20} /></button><span className="eyebrow"><span className="eyebrow-dot" /> WELCOME TO ROOFROOT</span><h2 id="login-title">Good to have you here.</h2><p className="modal-intro">Sign in with a demo account to try the renter or landlord view.</p><form className="property-form" onSubmit={signIn}><label>Email address<input name="email" type="email" placeholder="you@example.com" value={loginFields.email} onChange={(event) => { setLoginFields({ ...loginFields, email: event.target.value }); setLoginError(''); }} required /></label><label>Password<input name="password" type="password" placeholder="Demo password" value={loginFields.password} onChange={(event) => { setLoginFields({ ...loginFields, password: event.target.value }); setLoginError(''); }} required /></label>{loginError && <p className="login-error" role="alert">{loginError}</p>}<button className="button button-dark form-submit" type="submit">Log in <ArrowRight size={17} /></button></form><div className="demo-accounts"><span className="demo-accounts-title">DEMO LOGIN ACCOUNTS</span>{demoAccounts.map((account) => <button type="button" className="demo-account" key={account.role} onClick={() => fillDemo(account)}><span className="demo-account-avatar">{account.role === 'renter' ? 'R' : 'L'}</span><span className="demo-account-copy"><b>{account.name}</b><small>{account.email}</small><small>Password: {account.password}</small></span><span className="demo-account-use">Use</span></button>)}</div><p className="demo-note login-note">Demo-only sign-in: account details are checked in this browser and are not secure for real users.</p></section></div>}

    {showListForm && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowListForm(false)}><section className="modal list-modal" role="dialog" aria-modal="true" aria-labelledby="list-title"><button className="modal-close" onClick={() => setShowListForm(false)} aria-label="Close"><X size={20} /></button><span className="eyebrow"><span className="eyebrow-dot" /> FOR LANDLORDS</span><h2 id="list-title">Share your property.</h2><p className="modal-intro">Add the details below to preview your listing on this device.</p><form className="property-form" onSubmit={addListing}><div className="form-row"><label>Listing type<select name="mode"><option value="rent">For rent</option><option value="buy">For sale</option></select></label><label>Property type<select name="type"><option>Apartment</option><option>House</option><option>Villa</option></select></label></div><label>Listing title<input name="title" placeholder="e.g. Sunny 2 BHK near the park" required maxLength="70" /></label><label>City and area<input name="location" placeholder="e.g. Indiranagar, Bengaluru" required /></label><div className="form-row"><label>Price in rupees<input name="price" type="number" min="1" placeholder="Monthly rent or sale price" required /></label><label>Bedrooms<input name="beds" type="number" min="0" max="20" defaultValue="2" required /></label></div><div className="form-row"><label>Bathrooms<input name="baths" type="number" min="0" max="20" defaultValue="1" required /></label><label>Area (sq ft)<input name="area" type="number" min="1" placeholder="e.g. 950" required /></label></div><div className="form-row"><label>Furnishing<select name="furnished"><option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option></select></label><label>Your name<input name="landlord" placeholder="Landlord name" required /></label></div><label>Photo URL (optional)<input name="image" type="url" placeholder="https://..." /></label><label>About the home<textarea name="description" rows="3" placeholder="Share useful details about the property" /></label><p className="demo-note">Demo listing: saved in this browser only. It is not uploaded to a server.</p><button className="button button-dark form-submit" type="submit">Publish listing <ArrowRight size={17} /></button></form></section></div>}

    {selectedListing && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelectedListing(null)}><section className="modal details-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="modal-close" onClick={() => setSelectedListing(null)} aria-label="Close"><X size={20} /></button><img className="detail-image" src={selectedListing.image} alt={selectedListing.title} /><div className="detail-body"><span className="eyebrow"><span className="eyebrow-dot" /> {selectedListing.mode === 'rent' ? 'AVAILABLE TO RENT' : 'AVAILABLE TO BUY'} · {selectedListing.type.toUpperCase()}</span><h2 id="detail-title">{selectedListing.title}</h2><p className="detail-location"><MapPin size={16} /> {selectedListing.location}</p><strong className="detail-price">{formatPrice(selectedListing)}</strong><div className="detail-specs"><span><BedDouble size={17} /> {selectedListing.beds} bed</span><span><Bath size={17} /> {selectedListing.baths} bath</span><span><Ruler size={17} /> {Number(selectedListing.area).toLocaleString('en-IN')} sq ft</span></div><p className="detail-description">{selectedListing.description}</p><div className="landlord-info"><span className="landlord-avatar">{(selectedListing.landlord || 'R').slice(0, 1).toUpperCase()}</span><span><small>LISTED BY</small><b>{selectedListing.landlord || 'RoofRoot landlord'}</b></span></div>{requestSent ? <div className="request-success"><Check size={18} /><span><b>Request saved</b><small>This demo saved your viewing request in this browser only. It hasn’t been sent to the landlord.</small></span></div> : <form className="request-form" onSubmit={sendViewingRequest}><label>Your email<input type="email" name="email" placeholder="you@example.com" required /></label><label>Message<textarea name="message" rows="2" defaultValue="Hi, I would like to know more about this property and arrange a viewing." required /></label><button className="button button-dark form-submit" type="submit">Request a viewing <ArrowRight size={17} /></button></form>}</div></section></div>}
  </div>;
}

function PropertyCard({ listing, isSaved, onSave, onOpen }) {
  return <article className="property-card"><div className="property-photo"><img src={listing.image} alt={listing.title} loading="lazy" /><span className="listing-badge">{listing.mode === 'rent' ? 'For rent' : 'For sale'}</span><button className={`save-button ${isSaved ? 'saved' : ''}`} aria-label={isSaved ? 'Remove from saved homes' : 'Save home'} onClick={onSave}><Heart size={18} fill={isSaved ? 'currentColor' : 'none'} /></button></div><div className="property-info"><div className="property-location"><MapPin size={14} /> {listing.location}</div><h3>{listing.title}</h3><div className="property-specs"><span><BedDouble size={16} /> {listing.beds} bed</span><span><Bath size={16} /> {listing.baths} bath</span><span><Ruler size={16} /> {Number(listing.area).toLocaleString('en-IN')} sq ft</span></div><div className="property-card-bottom"><strong>{formatPrice(listing)}</strong><button className="view-link" onClick={onOpen}>View home <ArrowUpRight size={16} /></button></div></div></article>;
}

export default App;
