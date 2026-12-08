import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = file => createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,10);
const assetVersions = {css:version('styles.css'),js:version('app.js')};
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const data = read('data/projects.json');
const assets = read('data/assets.json');
const featuredIds=data.featuredProjectIds||[];
if(featuredIds.length!==12||new Set(featuredIds).size!==12||featuredIds.some(id=>!data.projects.some(p=>p.id===id)))throw new Error('Inicio requiere los 12 proyectos destacados válidos y sin repetir.');
const featuredRank=new Map(featuredIds.map((id,index)=>[id,index+1]));
const projectRank=new Map(data.projects.map((p,index)=>[p.id,index]));
const initialProjects=[...featuredIds.map(id=>data.projects.find(p=>p.id===id)),...data.projects.filter(p=>!featuredRank.has(p.id))];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories = Object.fromEntries(data.categories.map(c => [c.id, c.label]));
const labels = project => project.categories.map(c => categories[c]);
const image = (key, base, {thumb=false, eager=false, alt, className=''}={}) => {
  const a = assets.images[key];
  if (!a) throw new Error('Imagen no encontrada: ' + key);
  const s = thumb ? a.thumb : a.detail;
  const candidates=[a.thumb,a.detail].filter((variant,index,list)=>list.findIndex(other=>other.width===variant.width)===index);
  return `<img src="${base}${s.src}" ${thumb ? `srcset="${candidates.map(variant=>`${base}${variant.src} ${variant.width}w`).join(', ')}" sizes="(max-width: 599px) calc(100vw - 40px), (max-width: 959px) 45vw, 30vw"` : ''} width="${s.width}" height="${s.height}" alt="${esc(alt ?? a.alt)}" class="${className}" loading="${eager?'eager':'lazy'}" ${eager?'fetchpriority="high"':''} decoding="async">`;
};
const comparisonMarkup = (c,uid,base) => `<section class="comparison-block" style="--comparison-ratio:${assets.images[c.after].width/assets.images[c.after].height}" aria-labelledby="comparison-title-${uid}"><h3 id="comparison-title-${uid}">${esc(c.title)}</h3><div class="comparison" style="--position:50%;aspect-ratio:${assets.images[c.after].width}/${assets.images[c.after].height}"><div class="comparison-base">${image(c.after,base,{alt:c.title+' · Después'})}</div><div class="comparison-before">${image(c.before,base,{alt:c.title+' · Antes'})}</div><div class="comparison-rule" aria-hidden="true"><span></span></div><span class="comparison-tag before">Antes</span><span class="comparison-tag after">Después</span></div><label class="comparison-control" for="comparison-${uid}">Comparar antes y después<input id="comparison-${uid}" type="range" min="0" max="100" value="50" aria-label="Porcentaje visible de la imagen anterior de ${esc(c.title)}" data-comparison></label><div class="comparison-links"><a href="${base}${assets.images[c.before].detail.src}" data-lightbox data-caption="${esc(c.title)} · Antes">Ver antes</a><a href="${base}${assets.images[c.after].detail.src}" data-lightbox data-caption="${esc(c.title)} · Después">Ver después</a></div></section>`;
const header = (base, home) => `<a class="skip-link" href="#contenido">Saltar al contenido</a>
<header class="site-header"><div class="header-inner"><a class="wordmark" href="${base}index.html#inicio" aria-label="Gonzalo Varela, inicio">GV<span aria-hidden="true">.</span></a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav">Menú<span class="menu-lines" aria-hidden="true"></span></button>
<nav id="main-nav" aria-label="Navegación principal"><a href="${home?'#inicio':base+'index.html#inicio'}">Inicio</a><a href="${home?'#proyectos':base+'index.html#proyectos'}" ${!home?'aria-current="page"':''}>Proyectos</a><a href="${home?'#sobre-mi':base+'index.html#sobre-mi'}">Sobre mí</a><a href="${home?'#contacto':base+'index.html#contacto'}" class="nav-contact">Contacto</a></nav></div></header>`;
const footer = base => `<footer class="site-footer wrap"><a href="${base}index.html#inicio">Gonzalo Varela<span aria-hidden="true">.</span></a><p>Diseñador multimedial</p><a href="#top">Volver arriba</a></footer>`;
const shell = ({base, title, description, content, home=false}) => `<!doctype html>
<html lang="es-AR" id="top"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101010"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${base}styles.css?v=${assetVersions.css}"><script src="${base}app.js?v=${assetVersions.js}" defer></script></head><body>${header(base,home)}${content}${footer(base)}<dialog class="lightbox" aria-label="Imagen ampliada"><div class="lightbox-bar"><p class="lightbox-caption"></p><button class="lightbox-close" type="button" autofocus>Cerrar</button></div><img class="lightbox-image" alt=""><div class="lightbox-extra" hidden></div></dialog></body></html>\n`;
const card = (p, i) => {
  const isVideo = p.categories.includes('edicion-de-video');
  const isPDF = p.categories.includes('diseno-editorial') && p.documents.length === 1;
  const document = isPDF ? assets.documents.find(d=>d.src.endsWith('/'+p.documents[0]+'.pdf')) : null;
  if(isPDF && !document)throw new Error('PDF no encontrado: '+p.documents[0]);
  const videoURL = isVideo ? p.videos.map(v => v.youtubeUrl || v.instagramUrl).find(url => safeURL(url, ['https:'])) : null;
  const destination = isVideo
    ? videoURL ? `href="${esc(videoURL)}" target="_blank" rel="noopener noreferrer"` : `role="link" aria-disabled="true" aria-label="${esc(p.title)}: enlace de video pendiente"`
    : isPDF ? `href="${esc(document.src)}" target="_blank" rel="noopener noreferrer"`
    : `href="${assets.images[p.cover].detail.src}" data-lightbox data-caption="${esc(p.title)}"`;
  const badge = isVideo && !videoURL ? 'Enlace pendiente' : p.videos.length ? 'Video' : '';
  const actions = [
    ...p.comparisons.length ? [`<button class="card-action" type="button" data-lightbox-comparison="comparison-${p.id}" data-caption="${esc(p.title)} · Antes y después">Antes y después</button>`] : [],
    ...p.documents.map(id=>{
      const d=assets.documents.find(d=>d.src.endsWith('/'+id+'.pdf'));
      if(!d)throw new Error('PDF no encontrado: '+id);
      return `<a class="card-action" href="${d.src}" target="_blank" rel="noopener noreferrer" aria-label="Ver PDF: ${esc(d.title)} (abre en otra pestaña)">Ver PDF</a><a class="card-action" href="${d.src}" download aria-label="Descargar PDF: ${esc(d.title)}">Descargar PDF</a>`;
    })
  ].join('');
  return `<article class="project-card" data-categories="${p.categories.join(' ')}" data-project-id="${p.id}" data-project-order="${projectRank.get(p.id)}" data-featured-order="${featuredRank.get(p.id)||0}"${featuredRank.has(p.id)?'':' hidden'}><a class="project-card-link" ${destination}><div class="project-cover ${esc(p.coverStyle||'')}">${image(p.cover,'',{thumb:true,eager:i<3,alt:p.title})}${badge?`<span class="media-badge">${badge}</span>`:''}<span class="view-project">${isVideo?'Ver video':isPDF?'Ver PDF':'Ver imagen'}</span></div><div class="card-info"><h3>${esc(p.title)}</h3><p>${esc(labels(p)[0])}</p></div></a>${actions?`<div class="card-actions">${actions}</div>`:''}</article>`;
};
const pending = text => `<span class="pending">${text}</span>`;
const safeURL = (value, protocols) => {
  try {const u = new URL(value); return protocols.includes(u.protocol) ? value : null;} catch {return null;}
};
const contactIcon = kind => {
  const paths={phone:'<path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5 16.5 16.5 0 0 0 19.5 21a1.5 1.5 0 0 0 1.5-1.5V17l-5-2-2 2a13 13 0 0 1-7-7l2-2-2-5Z"/>',email:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',linkedin:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 10v7M7.5 7v.1M11 17v-7M11 13c0-4 6-4 6 0v4"/>'};
  return `<svg class="contact-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[kind]}</svg>`;
};
const s = data.site;
const externalLink = link => safeURL(link?.url,['https:']) ? `<a class="accent-link" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.text)}</a>` : '';
const linkedText = (text,link) => {
  const index=link?.text ? text.indexOf(link.text) : -1;
  if(index<0||!externalLink(link))return esc(text);
  return esc(text.slice(0,index))+externalLink(link)+esc(text.slice(index+link.text.length));
};
const comparisonTemplates = data.projects.filter(p=>p.comparisons.length).map(p=>`<template id="comparison-${p.id}">${p.comparisons.map((c,n)=>comparisonMarkup(c,p.id+'-'+n,'')).join('')}</template>`).join('');
const home = `<main id="contenido"><section class="hero wrap" id="inicio" aria-labelledby="hero-title"><div><p class="eyebrow"><span aria-hidden="true"></span>${esc(s.role)}</p><h1 id="hero-title">GONZALO VARELA<span>.</span></h1></div><div class="hero-aside"><p>${esc(s.intro)}</p><div class="category-picker"><button class="button primary category-trigger" type="button" data-category-toggle aria-expanded="false" aria-controls="category-options"><span><span class="sr-only">Categoría: </span><span data-selected-category>Ver proyectos</span></span><span class="category-chevron" aria-hidden="true"></span></button><div class="category-options" id="category-options" role="group" aria-label="Filtrar proyectos por categoría" aria-hidden="true" inert>${data.categories.map(c=>`<button type="button" class="filter${c.id==='inicio'?' active':''}" data-filter="${c.id}" data-description="${esc(c.description||'').replace(/\r/g,'&#13;').replace(/\n/g,'&#10;')}" aria-pressed="${c.id==='inicio'}">${esc(c.label)}</button>`).join('')}</div></div></div></section>
<section class="projects-section wrap" id="proyectos" aria-labelledby="projects-title"><div class="section-heading"><div><p class="eyebrow muted">PORTFOLIO</p><h2 id="projects-title">Una mirada. Distintas formas.</h2></div><p class="project-count" role="status" aria-live="polite" aria-atomic="true">DESTACADOS</p></div><p class="category-description" data-category-description hidden></p><div class="projects-grid">${initialProjects.map(card).join('')}</div>${comparisonTemplates}<p class="empty-state" hidden>No hay proyectos en esta categoría.</p></section>
<section class="about-section wrap" id="sobre-mi" aria-labelledby="about-title"><div class="about-photo${s.photo?' has-photo':''}">${s.photo?`<img src="${esc(s.photo)}" width="${s.photoWidth||800}" height="${s.photoHeight||1000}" alt="Retrato de Gonzalo Varela en blanco y negro" loading="lazy" decoding="async">`:'<span>Fotografía personal<small>Pendiente de incorporar</small></span>'}</div><div class="about-copy"><p class="eyebrow muted">SOBRE MÍ</p><h2 id="about-title">Gonzalo Varela<span>.</span></h2><p class="about-role">${esc(s.role)}</p><p class="about-description">${s.about?esc(s.about):'Presentación profesional pendiente de completar.'}</p><div class="about-details"><div><h3>Trayectoria</h3><p>${s.trajectory?linkedText(s.trajectory,s.trajectoryLink):'Contenido pendiente.'}</p></div><div><h3>Formación</h3><p>${s.education?esc(s.education):'Contenido pendiente.'}</p></div><div class="skills"><h3>Habilidades y herramientas</h3><p>${s.skills.length?s.skills.map(esc).join(' · '):'Contenido pendiente.'}</p></div></div>${s.cv?`<a class="button secondary" href="${esc(s.cv)}" download="Gonzalo-Varela-CV.pdf">Descargar CV</a>`:'<button class="button secondary" type="button" disabled>CV pendiente de incorporar</button>'}</div></section>
<section class="contact-section wrap" id="contacto" aria-labelledby="contact-title"><div><p class="eyebrow muted">CONTACTO</p><h2 id="contact-title">Hablemos de tu<br>próximo proyecto<span>.</span></h2></div><div class="contact-links"><div><h3>${contactIcon('phone')}Teléfono</h3>${s.phone?`<a href="tel:${esc(s.phone.replace(/[^+\d]/g,''))}">${esc(s.phone)}</a>`:pending('Teléfono pendiente de incorporar')}</div><div><h3>${contactIcon('email')}Correo electrónico</h3>${s.email?`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`:pending('Dirección pendiente de incorporar')}</div><div><h3>${contactIcon('linkedin')}LinkedIn</h3>${safeURL(s.linkedin,['https:'])?`<a href="${esc(s.linkedin)}" target="_blank" rel="noopener noreferrer">Ver perfil en LinkedIn</a>`:pending('Perfil pendiente de incorporar')}</div></div></section></main><noscript><p class="wrap">Activá JavaScript para cambiar de categoría, usar las comparaciones deslizantes y el reproductor de video.</p></noscript>`;

fs.writeFileSync(path.join(root,'index.html'),shell({base:'',home:true,title:'Gonzalo Varela · Diseñador multimedial',description:s.intro,content:home}));

const media = (key, base, extra='') => `<figure class="project-figure ${extra}"><a class="image-zoom" href="${base}${assets.images[key].detail.src}" data-lightbox data-caption="${esc(assets.images[key].alt)}" aria-label="Ampliar: ${esc(assets.images[key].alt)}">${image(key,base)}<span class="zoom-label" aria-hidden="true">Ampliar</span></a><figcaption>${esc(assets.images[key].alt)}</figcaption></figure>`;
const youtubeID = value => {
  if (!value) return null;
  if (/^[\w-]{11}$/.test(value)) return value;
  try {const u=new URL(value); if(!['www.youtube.com','youtube.com','m.youtube.com','youtu.be'].includes(u.hostname)) return null; const id=u.hostname==='youtu.be'?u.pathname.split('/')[1] : u.searchParams.get('v') || u.pathname.split('/')[2]; return /^[\w-]{11}$/.test(id||'')?id:null;}catch{return null;}
};
const detailProjects = data.projects.filter(p=>!p.galleryOnly);
for (let i=0;i<detailProjects.length;i++) {
  const p = detailProjects[i];
  if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error('ID no válido');
  const base='../../';
  const previous=detailProjects[(i-1+detailProjects.length)%detailProjects.length];
  const next=detailProjects[(i+1)%detailProjects.length];
  const comparisons=p.comparisons.map((c,n)=>comparisonMarkup(c,'detail-'+n,base)).join('');
  const videos=p.videos.map(v=>{
    const id=youtubeID(v.youtubeUrl);
    const instagram=safeURL(v.instagramUrl,['https:']);
    const frame=id?`<button class="video-start${v.posterOverlay==='bottom'?' overlay-bottom':''}" type="button" data-youtube="${id}" data-title="${esc(v.title)}">${image(v.poster,base,{alt:''})}<span class="video-play"><span class="play-icon" aria-hidden="true"></span>Reproducir video</span></button>`:instagram?`<a class="video-start instagram-card" href="${esc(instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Ver ${esc(v.title)} en Instagram (abre en otra pestaña)">${image(v.poster,base,{alt:'Fotograma del resumen de show de Pasajero Infinito'})}<span class="video-play"><span class="play-icon" aria-hidden="true"></span>Ver en Instagram</span></a>`:`<div class="video-pending"><span class="play-icon" aria-hidden="true"></span><p>Video en YouTube</p><span>Enlace pendiente de incorporar</span></div>`;
    const external=id?`<a class="video-external" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">Ver en YouTube</a>`:instagram?`<a class="video-external" href="${esc(instagram)}" target="_blank" rel="noopener noreferrer">Ver publicación en Instagram</a>`:'';
    return `<section class="video-block"><h3>${esc(v.title)}</h3><div class="video-frame ${v.orientation==='portrait'?'portrait':''}">${frame}</div>${external}</section>`;
  }).join('');
  const docs=p.documents.map(id=>{const d=assets.documents.find(d=>d.src.endsWith('/'+id+'.pdf'));if(!d)throw new Error('PDF no encontrado: '+id);return `<article class="document-card"><div><h3>${esc(d.title)}</h3><p>PDF · ${d.pages} páginas · ${(d.bytes/1048576).toFixed(1).replace('.',',')} MiB</p></div><div class="document-actions"><a class="button secondary" href="${base}${d.src}" target="_blank" rel="noopener">Ver PDF<span class="sr-only"> (abre en otra pestaña)</span></a><a class="text-link" href="${base}${d.src}" download>Descargar PDF</a></div></article>`;}).join('');
  const content=`<main id="contenido" class="project-page wrap"><a class="back-link" href="${base}index.html#proyectos" data-back-to-gallery>Volver a proyectos</a><header class="project-intro"><p class="eyebrow muted">${esc(labels(p)[0])}</p><h1>${esc(p.title)}<span>.</span></h1><div class="project-meta"><div><h2>Categoría</h2><p>${labels(p).map(esc).join(' · ')}</p></div><div><h2>Cliente</h2><p>${p.client?esc(p.client):pending('Por completar')}</p></div><div><h2>Año</h2><p>${p.year?esc(p.year):pending('Por completar')}</p></div></div><p class="project-description${p.description?'':' pending'}">${p.description?esc(p.description):'Descripción del proyecto pendiente de completar.'}${p.externalLink?'<br>'+externalLink(p.externalLink):''}</p></header><div class="project-main-image ${esc(p.coverStyle||'')}"><a href="${base}${assets.images[p.cover].detail.src}" data-lightbox data-caption="${esc(p.title)}" aria-label="Ampliar imagen principal de ${esc(p.title)}">${image(p.cover,base,{eager:true,alt:p.title})}<span class="zoom-label" aria-hidden="true">Ampliar</span></a></div>${p.comparisons.length?`<section class="project-section"><div class="detail-heading"><p class="eyebrow muted">PROCESO</p><h2>Antes y después</h2></div><div class="comparisons-grid">${comparisons}</div></section>`:''}${p.images.length?`<section class="project-section" aria-label="Imágenes del proyecto"><div class="project-image-grid">${p.images.map(k=>media(k,base)).join('')}</div></section>`:''}${videos?`<section class="project-section"><div class="detail-heading"><p class="eyebrow muted">AUDIOVISUAL</p><h2>El proyecto en movimiento</h2></div><div class="videos-grid">${videos}</div></section>`:''}${docs?`<section class="project-section"><div class="detail-heading"><p class="eyebrow muted">DISEÑO EDITORIAL</p><h2>Explorar los documentos</h2></div>${docs}</section>`:''}<nav class="project-pagination" aria-label="Más proyectos"><a href="../${previous.id}/index.html"><span>Proyecto anterior</span><strong>${esc(previous.title)}</strong></a><a href="../${next.id}/index.html"><span>Proyecto siguiente</span><strong>${esc(next.title)}</strong></a></nav><a class="button secondary bottom-back" href="${base}index.html#proyectos" data-back-to-gallery>Volver a la galería</a></main>`;
  const dir=path.join(root,'proyectos',p.id);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),shell({base,title:p.title+' · Gonzalo Varela',description:p.description||p.title+' · '+labels(p).join(', ')+' · Portfolio de Gonzalo Varela.',content}));
}
console.log(`Generadas: inicio + ${detailProjects.length} páginas de proyecto; ${data.projects.length-detailProjects.length} trabajos solo en galería.`);
