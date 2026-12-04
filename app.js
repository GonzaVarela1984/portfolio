(() => {
  'use strict';
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => [...el.querySelectorAll(s)];

  const toggle=$('.menu-toggle'), nav=$('#main-nav');
  const closeMenu=()=>{toggle?.setAttribute('aria-expanded','false');nav?.classList.remove('open');};
  toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);});
  $$('a',nav).forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();toggle.focus();}});
  document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
  matchMedia('(min-width: 700px)').addEventListener('change',e=>{if(e.matches)closeMenu();});

  const filters=$$('[data-filter]'), cards=$$('.project-card');
  const store=(key,value)=>{try{sessionStorage.setItem(key,value);}catch{}};
  const stored=key=>{try{return sessionStorage.getItem(key);}catch{return null;}};
  if(filters.length){
    const grid=$('.projects-grid');
    const categoryOrder=[...cards].sort((a,b)=>Number(a.dataset.projectOrder)-Number(b.dataset.projectOrder));
    const featuredOrder=[...cards].sort((a,b)=>(Number(a.dataset.featuredOrder)||Number.MAX_SAFE_INTEGER)-(Number(b.dataset.featuredOrder)||Number.MAX_SAFE_INTEGER)||Number(a.dataset.projectOrder)-Number(b.dataset.projectOrder));
    const apply=(category,updateURL=false)=>{
      if(!filters.some(b=>b.dataset.filter===category))category='inicio';
      filters.forEach(b=>{const on=b.dataset.filter===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
      (category==='inicio'?featuredOrder:categoryOrder).forEach(card=>grid.appendChild(card));
      let count=0;
      cards.forEach(c=>{const show=category==='inicio'?Number(c.dataset.featuredOrder)>0:c.dataset.categories.split(' ').includes(category);c.hidden=!show;if(show)count++;});
      $('.project-count').textContent=`${count} ${count===1?'proyecto':'proyectos'}`;
      $('.empty-state').hidden=count>0;
      store('portfolio-filter',category);
      if(updateURL){const url=new URL(location.href);if(category==='inicio')url.searchParams.delete('categoria');else url.searchParams.set('categoria',category);url.hash='proyectos';try{history.pushState({category},'',url);}catch{/* Los filtros también funcionan si el navegador restringe history en file://. */}}
    };
    filters.forEach(b=>b.addEventListener('click',()=>apply(b.dataset.filter,true)));
    apply(new URLSearchParams(location.search).get('categoria')||'inicio');
    addEventListener('popstate',()=>apply(new URLSearchParams(location.search).get('categoria')||'inicio'));
    if('IntersectionObserver' in window){
      const sections=$$('main > section[id]');
      const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){$$('a',nav).forEach(a=>{if(a.hash==='#'+entry.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}});},{rootMargin:'-20% 0px -55% 0px'});
      sections.forEach(s=>observer.observe(s));
    }
  }
  $$('[data-back-to-gallery]').forEach(a=>{const category=stored('portfolio-filter');if(category&&category!=='inicio'){const url=new URL(a.href);url.searchParams.set('categoria',category);a.href=url.href;}});

  $$('[data-comparison]').forEach(input=>{const comparison=$('.comparison',input.closest('.comparison-block'));input.addEventListener('input',()=>comparison.style.setProperty('--position',input.value+'%'));});

  const dialog=$('.lightbox'), viewer=$('.lightbox-image'), caption=$('.lightbox-caption');
  if(dialog&&typeof dialog.showModal==='function'){
    $$('[data-lightbox]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();viewer.src=a.href;viewer.alt=a.dataset.caption||'';caption.textContent=a.dataset.caption||'';dialog.showModal();document.body.classList.add('modal-open');}));
    $('.lightbox-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');viewer.removeAttribute('src');});
  }

  $$('[data-youtube]').forEach(button=>button.addEventListener('click',()=>{
    const id=button.dataset.youtube;
    if(!/^[\w-]{11}$/.test(id))return;
    const iframe=document.createElement('iframe');
    iframe.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=0&rel=0`;
    iframe.title=button.dataset.title||'Video del proyecto';
    iframe.allow='accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
    iframe.tabIndex=0;button.replaceWith(iframe);iframe.focus();
  }));
})();
