(() => {
  const init = async () => {
    const API = window.API_URL_PHP;
    // Selector más tolerante
    const cont = document.querySelector('.news-content') || document.querySelector('.news .container .news-content');
    if (!cont) return;

    try {
      
      const r = await fetch(`${API}controller/get_noticias.php?solo_activas=1`);
      const d = await r.json();
      if (!d.exito || !Array.isArray(d.noticias) || d.noticias.length === 0) return;

     
      const noticiasHTML = d.noticias.map(n => {
        const textoParrafos = (n.texto || '').split(/\n+/).map(p => p.trim()).filter(Boolean);
        const htmlTexto = [
          `<a href="${n.link}" target="_blank" rel="noopener noreferrer"><h1>${n.titulo}</h1></a>`,
          ...textoParrafos.map(p => `<p>${p}</p>`)
        ].join('');

        let imgSrc = n.imagen_path || './Assets/Imagenes/13e3418e-aea7-4357-938b-93d719cafe94-1-1536x915.jpeg';
        if (!/^https?:/i.test(imgSrc) && !imgSrc.startsWith('./') && !imgSrc.startsWith('/')) {
          imgSrc = `./${imgSrc}`;
        }

        return `
          <div class="news-item">
            <div class="news-image">
              <img src="${imgSrc}" alt="${n.titulo}" loading="lazy">
            </div>
            <div class="news-text">${htmlTexto}</div>
          </div>
        `;
      }).join('');

      cont.innerHTML = noticiasHTML;
    } catch (e) {
      
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

