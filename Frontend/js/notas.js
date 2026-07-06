(function(){
  function q(id){return document.getElementById(id)}
  function esc(t){return (t||'').replace(/"/g,'&quot;')}

  function openForm(id_contacto, nota){
    var ov=q('mc-nota'); if(!ov){ov=document.createElement('div'); ov.id='mc-nota'; ov.className='mc-nota-overlay'; document.body.appendChild(ov)}
    var edit=!!(nota&&nota.id)
    ov.innerHTML=''
      +'<div class="mc-nota-modal">'
        +'<div class="mc-nota-header">'
          +'<h3>'+(edit?'Editar nota':'Nueva nota')+'</h3>'
          +'<span class="mc-nota-close" onclick="window.mcCloseNota()">&times;</span>'
        +'</div>'
        +'<form id="mc-nota-form" class="mc-nota-form">'
          +'<input type="hidden" id="mc-nota-id" value="'+(nota&&nota.id||'')+'">'
          +'<div class="mc-nota-row">'
            +'<label for="mc-nota-titulo">Título</label>'
            +'<input type="text" id="mc-nota-titulo" class="mc-nota-input" required value="'+esc(nota&&nota.titulo)+'">'
          +'</div>'
          +'<div class="mc-nota-row">'
            +'<label for="mc-nota-contenido">Contenido</label>'
            +'<textarea id="mc-nota-contenido" class="mc-nota-textarea" rows="5" required>'+(nota&&nota.contenido||'')+'</textarea>'
          +'</div>'
          +'<div class="mc-nota-actions">'
            +'<button type="submit" class="mc-btn-nota">Guardar</button>'
            +'<button type="button" class="mc-btn-nota mc-btn-nota--sec" onclick="window.mcCloseNota()">Cancelar</button>'
          +'</div>'
        +'</form>'
      +'</div>'
    ov.style.display='flex'

    ov.onclick=function(e){ if(e.target===ov) window.mcCloseNota() }

    var f=q('mc-nota-form')
    f.onsubmit=function(ev){
      ev.preventDefault()
      var fd=new FormData()
      fd.append('id_contacto', id_contacto)
      var id=q('mc-nota-id').value
      var titulo=q('mc-nota-titulo').value.trim()
      var contenido=q('mc-nota-contenido').value.trim()
      if(id) fd.append('id', id)
      fd.append('titulo', titulo)
      fd.append('contenido', contenido)
      fetch(window.urlNotasSave,{method:'POST',body:fd})
        .then(function(){ window.mcCloseNota(); window.verNotas(id_contacto) })
        .catch(function(){ alert('Error al guardar nota') })
    }
  }

  window.mcCloseNota=function(){ var ov=q('mc-nota'); if(ov){ ov.style.display='none'; ov.innerHTML='' } }
  window.mcAddNota=function(id_contacto){ openForm(id_contacto,null) }
  window.mcEditNota=function(id,id_contacto){
    fetch(window.urlNotasGet+'?id_contacto='+id_contacto)
      .then(function(r){return r.json()})
      .then(function(d){ var n=(d.notas||[]).find(function(x){return x.id===id})||{id:id}; openForm(id_contacto,n) })
      .catch(function(){ alert('Error al cargar la nota') })
  }
})();

