export async function getPackages() {
  const response = await fetch('/api/packages');
  if (!response.ok) throw new Error('Could not load packages');
  return response.json();
}

export async function createBooking(payload) {
  const response = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Booking failed');
  return data;
}

export async function getBooking(reference) {
  const response = await fetch(`/api/bookings/${encodeURIComponent(reference)}`);
  if (!response.ok) throw new Error('Booking not found');
  return response.json();
}
