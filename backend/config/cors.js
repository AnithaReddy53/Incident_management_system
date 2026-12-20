const FIREBASE_ORIGIN = 'https://incident-management-syst-56fe4.web.app';

export function createCorsOriginOption(clientUrl) {
  const allowedOrigins = new Set([
    clientUrl,
    FIREBASE_ORIGIN,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ].filter(Boolean));

  return (origin, callback) => {
    callback(null, !origin || allowedOrigins.has(origin));
  };
}
