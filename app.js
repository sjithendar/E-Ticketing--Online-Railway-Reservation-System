// Simple front-end demo for E-Ticketing (no backend).
// Data persisted in localStorage under key 'eticket_bookings'.
// Trains are mocked via an in-memory list.

const trains = [
  { id: 'T101', name: 'Intercity Express', from: 'Hyderabad', to: 'Vijayawada', depart: '07:00', arrive: '10:20', duration: '3h20m', seats: { 'Sleeper': 40, 'AC 3 Tier': 20, 'AC 2 Tier': 10 } },
  { id: 'T202', name: 'Coastal Mail', from: 'Hyderabad', to: 'Chennai', depart: '11:30', arrive: '19:45', duration: '8h15m', seats: { 'Sleeper': 60, 'AC 3 Tier': 35, 'AC 2 Tier': 12 } },
  { id: 'T303', name: 'Fast Passenger', from: 'Vijayawada', to: 'Chennai', depart: '09:40', arrive: '13:10', duration: '3h30m', seats: { 'Sleeper': 50, 'AC 3 Tier': 26, 'AC 2 Tier': 8 } },
  { id: 'T404', name: 'Night Liner', from: 'Hyderabad', to: 'Bengaluru', depart: '21:15', arrive: '05:00', duration: '7h45m', seats: { 'Sleeper': 72, 'AC 3 Tier': 40, 'AC 2 Tier': 15 } },
];

// helpers
const $ = id => document.getElementById(id);
const storageKey = 'eticket_bookings';

function loadBookings(){
  try {
    return JSON.parse(localStorage.getItem(storageKey) || '[]');
  } catch(e){ return []; }
}
function saveBookings(list){
  localStorage.setItem(storageKey, JSON.stringify(list));
}

function renderResults(matching, selectedClass, dateStr){
  const results = $('results');
  results.innerHTML = '';
  if (matching.length === 0){
    results.innerHTML = '<div class="small">No trains found for this route.</div>';
    return;
  }
  matching.forEach(train => {
    // compute availability for selected date/class (simulate by seeding with date)
    const avail = computeAvailability(train, selectedClass, dateStr);
    const div = document.createElement('div');
    div.className = 'train';
    div.innerHTML = `
      <div class="train-details">
        <h3>${train.name} <span class="small">(${train.id})</span></h3>
        <div class="meta">${train.from} → ${train.to} • ${train.depart} - ${train.arrive} • ${train.duration}</div>
        <div class="meta">Class: ${selectedClass} • Seats available: <strong>${avail}</strong></div>
      </div>
      <div>
        <button class="btn primary" data-train='${train.id}'>Book</button>
      </div>
    `;
    results.appendChild(div);
  });

  // attach book handlers
  results.querySelectorAll('button[data-train]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const trainId = e.currentTarget.dataset.train;
      openBookingModal(trainId, selectedClass, dateStr);
    });
  });
}

function computeAvailability(train, selectedClass, dateStr){
  // deterministic pseudo-random based on train id + date + class so availability is stable per date
  const seed = [...train.id, selectedClass, dateStr].join('|').split('').reduce((s,ch)=> s + ch.charCodeAt(0), 0);
  const max = train.seats[selectedClass] ?? 0;
  // simple pseudo-random within range (20%..100%)
  const min = Math.max(0, Math.floor(max * 0.2));
  const avail = min + (seed % (max - min + 1 || 1));
  // subtract already booked seats for that train/date/class
  const booked = loadBookings().filter(b => b.trainId === train.id && b.date === dateStr && b.classType === selectedClass).length;
  return Math.max(0, avail - booked);
}

function searchHandler(e){
  e.preventDefault();
  const from = $('from').value.trim();
  const to = $('to').value.trim();
  const date = $('date').value;
  const classType = $('classSelect').value;
  if (!from || !to || !date) return;
  const matching = trains.filter(t => t.from.toLowerCase() === from.toLowerCase() && t.to.toLowerCase() === to.toLowerCase());
  renderResults(matching, classType, date);
}

let currentBookingContext = null;

function openBookingModal(trainId, classType, dateStr){
  currentBookingContext = { trainId, classType, date: dateStr };
  const train = trains.find(t => t.id === trainId);
  $('modalTitle').textContent = `Book: ${train.name} (${train.id}) — ${classType} — ${dateStr}`;
  $('passengerName').value = '';
  $('passengerAge').value = '';
  $('passengerPhone').value = '';
  showModal(true);
}

function showModal(show){
  const modal = $('modal');
  if (show){
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden','false');
  } else {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden','true');
  }
}

function confirmBooking(e){
  e.preventDefault();
  if (!currentBookingContext) return;
  const name = $('passengerName').value.trim();
  const age = Number($('passengerAge').value);
  const phone = $('passengerPhone').value.trim();
  if (!name || !phone) return alert('Please enter passenger details.');
  // check availability again
  const avail = computeAvailability(trains.find(t => t.id === currentBookingContext.trainId), currentBookingContext.classType, currentBookingContext.date);
  if (avail <= 0) {
    alert('Sorry, no seats available.');
    showModal(false);
    return;
  }
  // create booking
  const bookings = loadBookings();
  const pnr = 'PNR' + Date.now().toString(36).slice(-6).toUpperCase();
  const booking = {
    id: pnr,
    trainId: currentBookingContext.trainId,
    trainName: trains.find(t => t.id === currentBookingContext.trainId).name,
    classType: currentBookingContext.classType,
    date: currentBookingContext.date,
    passenger: { name, age, phone },
    bookedAt: new Date().toISOString()
  };
  bookings.push(booking);
  saveBookings(bookings);
  showModal(false);
  renderBookings();
  // quick confirmation
  alert(`Booking confirmed!\nPNR: ${pnr}\nTrain: ${booking.trainName}`);
}

function renderBookings(){
  const list = $('bookingsList');
  const bookings = loadBookings();
  if (bookings.length === 0){
    list.innerHTML = '<div class="small">No bookings yet.</div>';
    return;
  }
  list.innerHTML = '';
  bookings.slice().reverse().forEach(b => {
    const div = document.createElement('div');
    div.className = 'ticket';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <strong>${b.trainName} <span class="small">(${b.trainId})</span></strong>
          <div class="small">${b.date} • ${b.classType}</div>
        </div>
        <div style="text-align:right">
          <div class="small">PNR</div>
          <div><strong>${b.id}</strong></div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
        <div>
          <div class="small">Passenger</div>
          <div>${b.passenger.name} • ${b.passenger.age} yrs</div>
        </div>
        <div>
          <button class="btn danger" data-cancel='${b.id}'>Cancel</button>
        </div>
      </div>
    `;
    list.appendChild(div);
  });
  // attach cancel handlers
  list.querySelectorAll('button[data-cancel]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.cancel;
      if (!confirm('Cancel this booking?')) return;
      cancelBooking(id);
    });
  });
}

function cancelBooking(pnr){
  let bookings = loadBookings();
  bookings = bookings.filter(b => b.id !== pnr);
  saveBookings(bookings);
  renderBookings();
  alert('Booking cancelled.');
}

// init
document.addEventListener('DOMContentLoaded', () => {
  $('searchForm').addEventListener('submit', searchHandler);
  $('bookForm').addEventListener('submit', confirmBooking);
  $('closeModal').addEventListener('click', () => showModal(false));
  $('cancelModal').addEventListener('click', () => showModal(false));
  // quick demo presets for convenience
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0,10);
  $('date').value = tomorrow;
  $('from').value = 'Hyderabad';
  $('to').value = 'Vijayawada';
  renderBookings();
});
