function getHealth(req, res) {
  return res.status(200).json({
    status: 'ok',
    service: 'event-ticket-booking-api',
    timestamp: new Date().toISOString(),
  });
}

module.exports = { getHealth };
