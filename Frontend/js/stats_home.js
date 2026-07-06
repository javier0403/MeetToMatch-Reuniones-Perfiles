document.addEventListener('DOMContentLoaded', async () => {
  const API = window.API_URL_PHP;

  const $visitas = document.getElementById('stat-visitas');
  const $creativos = document.getElementById('stat-creativos');
  const $matches = document.getElementById('stat-matches');

  function formatearTope(valor, tope, sufijo) {
    if (typeof valor !== 'number') return '0';
    return valor >= tope ? `+${tope}` : String(valor);
  }

  
  function placeholderHastaMeta(valor, tope) {
    if (typeof valor !== 'number') return `+${tope}`;
    return valor < tope ? `+${tope}` : String(valor);
  }

  try {
    
    const rVis = await fetch(`${API}controller/get_visitas.php`);
    const dVis = await rVis.json().catch(() => ({ exito: false }));
    if (dVis && dVis.exito) {
      $visitas.textContent = placeholderHastaMeta(Number(dVis.visitas || 0), 1000);
    }
  } catch (e) {
    
  }

  try {
    // 2) Creativos registrados (activos): cuenta desde DB
    const rC = await fetch(`${API}controller/get_perfiles.php`);
    const perfiles = await rC.json().catch(() => []);
    const totalCreativos = Array.isArray(perfiles) ? perfiles.length : 0;
    $creativos.textContent = placeholderHastaMeta(totalCreativos, 100);
  } catch (e) {
    
  }

  try {
   
    const rM = await fetch(`${API}controller/stats_matches.php`);
    const dM = await rM.json().catch(() => ({ exito: false }));
    if (dM && dM.exito) {
      $matches.textContent = String(dM.matches);
    }
  } catch (e) {
    
  }
});

