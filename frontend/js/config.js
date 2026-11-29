(function () {
  const isLocal = ['localhost', '127.0.0.1', ''].includes(window.location.hostname);

  const LOCAL_API_BASE = 'http://localhost:5000/api';
  const LOCAL_IMG_BASE = 'http://localhost:5000';

  const origin = window.location.origin.replace(/\/+$/, '');
  const PRODUCTION_API_BASE = `${origin}/api`;
  const PRODUCTION_IMG_BASE = origin;

  window.SOLTR_CONFIG = {
    API: isLocal ? LOCAL_API_BASE : PRODUCTION_API_BASE,
    IMG: isLocal ? LOCAL_IMG_BASE : PRODUCTION_IMG_BASE,
  };
})();