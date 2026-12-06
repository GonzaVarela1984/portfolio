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
    const picker=$('.category-picker'), categoryToggle=$('[data-category-toggle]'), options=$('#category-options'), selected=$('[data-selected-category]');
    const positionCategories=()=>{
      if(!picker||!categoryToggle||!options)return;
      const rect=categoryToggle.getBoundingClientRect(), headerBottom=$('.site-header')?.getBoundingClientRect().bottom||0;
      const below=window.innerHeight-rect.bottom-24, above=rect.top-headerBottom-24;
      const upward=below<180&&above>below;
      picker.classList.toggle('opens-up',upward);
      options.style.setProperty('--category-space',Math.max(96,Math.floor(upward?above:below))+'px');
    };
    const closeCategories=(restoreFocus=false)=>{
      picker?.classList.remove('open');categoryToggle?.setAttribute('aria-expanded','false');
      if(options){options.inert=true;options.setAttribute('aria-hidden','true');}
      if(restoreFocus)categoryToggle?.focus({preventScroll:true});
    };
    const openCategories=(focusOption=false)=>{
      if(!picker||!options)return;
      positionCategories();
      options.inert=false;options.setAttribute('aria-hidden','false');
      picker.classList.add('open');categoryToggle.setAttribute('aria-expanded','true');
      if(focusOption)(filters.find(b=>b.getAttribute('aria-pressed')==='true')||filters[0]).focus();
    };
    categoryToggle?.addEventListener('click',()=>{if(categoryToggle.getAttribute('aria-expanded')==='true')closeCategories();else openCategories();});
    categoryToggle?.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openCategories(true);}});
    options?.addEventListener('keydown',e=>{
      const index=filters.indexOf(e.target);if(index<0)return;
      const next=e.key==='ArrowDown'?(index+1)%filters.length:e.key==='ArrowUp'?(index+filters.length-1)%filters.length:e.key==='Home'?0:e.key==='End'?filters.length-1:null;
      if(next!==null){e.preventDefault();filters[next].focus();}
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picker?.classList.contains('open')){e.preventDefault();closeCategories(true);}});
    document.addEventListener('click',e=>{if(picker&&!picker.contains(e.target))closeCategories();});
    document.addEventListener('focusin',e=>{if(picker&&!picker.contains(e.target))closeCategories();});
    addEventListener('resize',()=>{if(picker?.classList.contains('open'))positionCategories();});
    const categoryOrder=[...cards].sort((a,b)=>Number(a.dataset.projectOrder)-Number(b.dataset.projectOrder));
    const featuredOrder=[...cards].sort((a,b)=>(Number(a.dataset.featuredOrder)||Number.MAX_SAFE_INTEGER)-(Number(b.dataset.featuredOrder)||Number.MAX_SAFE_INTEGER)||Number(a.dataset.projectOrder)-Number(b.dataset.projectOrder));
    const apply=(category,updateURL=false)=>{
      if(!filters.some(b=>b.dataset.filter===category))category='inicio';
      filters.forEach(b=>{const on=b.dataset.filter===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
      if(selected)selected.textContent=category==='inicio'?'Ver proyectos':filters.find(b=>b.dataset.filter===category).textContent.trim();
      const description=$('[data-category-description]');
      if(description){const text=category==='inicio'?'':(filters.find(b=>b.dataset.filter===category).dataset.description||'').trim();description.textContent=text;description.hidden=!text;}
      (category==='inicio'?featuredOrder:categoryOrder).forEach(card=>grid.appendChild(card));
      let count=0;
      cards.forEach(c=>{const show=category==='inicio'?Number(c.dataset.featuredOrder)>0:c.dataset.categories.split(' ').includes(category);c.hidden=!show;if(show)count++;});
      $('.project-count').textContent=category==='inicio'?'DESTACADOS':`${count} ${count===1?'proyecto':'proyectos'}`;
      $('.empty-state').hidden=count>0;
      store('portfolio-filter',category);
      if(updateURL){const url=new URL(location.href);if(category==='inicio')url.searchParams.delete('categoria');else url.searchParams.set('categoria',category);url.hash='proyectos';try{history.pushState({category},'',url);}catch{/* Los filtros también funcionan si el navegador restringe history en file://. */}}
    };
    filters.forEach(b=>b.addEventListener('click',()=>{
      apply(b.dataset.filter,true);closeCategories(true);
      $('#proyectos')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    }));
    apply(new URLSearchParams(location.search).get('categoria')||'inicio');
    addEventListener('popstate',()=>{apply(new URLSearchParams(location.search).get('categoria')||'inicio');closeCategories();});
    if('IntersectionObserver' in window){
      const sections=$$('main > section[id]');
      const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){$$('a',nav).forEach(a=>{if(a.hash==='#'+entry.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}});},{rootMargin:'-20% 0px -55% 0px'});
      sections.forEach(s=>observer.observe(s));
    }
  }
  $$('[data-back-to-gallery]').forEach(a=>{const category=stored('portfolio-filter');if(category&&category!=='inicio'){const url=new URL(a.href);url.searchParams.set('categoria',category);a.href=url.href;}});

  const bindComparisons=root=>$$('[data-comparison]',root).forEach(input=>{const comparison=$('.comparison',input.closest('.comparison-block'));input.addEventListener('input',()=>comparison.style.setProperty('--position',input.value+'%'));});
  bindComparisons(document);

  const dialog=$('.lightbox'), viewer=$('.lightbox-image'), caption=$('.lightbox-caption'), extra=$('.lightbox-extra');
  if(dialog&&typeof dialog.showModal==='function'){
    let opener=null,position=null;
    const openViewer=trigger=>{
      if(dialog.open)return;
      opener=trigger;position={x:window.scrollX,y:window.scrollY};
      dialog.showModal();document.body.classList.add('modal-open');
    };
    const bindImages=root=>$$('[data-lightbox]',root).forEach(a=>a.addEventListener('click',e=>{
      e.preventDefault();
      if(extra){extra.hidden=true;extra.replaceChildren();}
      viewer.hidden=false;viewer.src=a.href;viewer.alt=a.dataset.caption||'';caption.textContent=a.dataset.caption||'';
      openViewer(a);
    }));
    bindImages(document);
    $$('[data-lightbox-comparison]').forEach(button=>button.addEventListener('click',()=>{
      const template=document.getElementById(button.dataset.lightboxComparison);
      if(!template||!extra)return;
      extra.replaceChildren(template.content.cloneNode(true));extra.hidden=false;
      viewer.hidden=true;viewer.removeAttribute('src');caption.textContent=button.dataset.caption||'Antes y después';
      bindComparisons(extra);bindImages(extra);openViewer(button);
    }));
    $('.lightbox-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{
      document.body.classList.remove('modal-open');viewer.removeAttribute('src');viewer.hidden=false;
      if(extra){extra.hidden=true;extra.replaceChildren();}
      opener?.focus({preventScroll:true});
      if(position&&(window.scrollX!==position.x||window.scrollY!==position.y))window.scrollTo({left:position.x,top:position.y,behavior:'instant'});
      opener=null;position=null;
    });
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
