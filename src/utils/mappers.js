export const toPublicUser = (user) => ({
  id: user._id,
  first_name: user.first_name,
  last_name: user.last_name,
  email: user.email,
  role: user.role
});

export const toPublicEvent = (event) => ({
  id: event._id,
  title: event.title,
  description: event.description,
  date: event.date,
  location: event.location,
  capacity: event.capacity,
  status: event.status,
  organizer: event.organizer
});
