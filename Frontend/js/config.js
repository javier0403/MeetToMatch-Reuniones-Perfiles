window.API_URL = (window.location.hostname === 'localhost' || 
  window.location.hostname === '127.0.0.1')
? 'http://localhost/match-creativo/'
: 'https://test.matchcreativo.cl';



window.API_URL_PHP = (window.location.hostname === 'localhost' || 
  window.location.hostname === '127.0.0.1')
? 'http://localhost/match-creativo/Backend/'
: 'https://test.matchcreativo.cl/Backend/';