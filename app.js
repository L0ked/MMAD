const $ = id => document.getElementById(id)
const fmt = (n,d=2) => n.toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d})
const value = (x,k) => k===1 ? fmt(x,0) : fmt(x)+' %'
const names=['Цифровые продажи','Покупки на ставку','Рентабельность']
const colors=['#169948','#397be2','#e68125']
const icons=['M2 3h3l3 13h11l3-10H6M10 20h.1M18 20h.1','M5 21v-6m7 6V9m7 12V3','M4 20L20 4M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0']
const last=historyData[6]
const series=k=>historyData.map(row=>row[k])
function path(points){
 return points.reduce((s,[x,y],i)=>{
  if(!i)return 'M'+x+' '+y
  const [a,b]=points[i-1], m=(x+a)/2
  return s+' C'+m+' '+b+' '+m+' '+y+' '+x+' '+y
 },'')
}
function area(points,id,color,bottom){
 const line=path(points)
 return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".23"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
 <path d="${line} V${bottom} H${points[0][0]}Z" fill="url(#${id})"/>
 <path d="${line}" stroke="${color}" fill="none" stroke-width="3"/>`
}
$('stats').innerHTML=names.map((name,k)=>{
 const v=series(k), c=colors[k], max=Math.max(...v), min=Math.min(...v)
 const points=v.map((n,i)=>[2+i*19,46-38*(n-min)/(max-min)])
 return `<a href="#data" class="panel" style="--c:${c};--bg:${c}15">
 <div class="title"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>${k?name:'Доля цифровых продаж'}</div>
 <b>${value(last[k],k)}</b><small>За 2025 год</small>
 <svg viewBox="0 0 124 64" aria-hidden="true">${area(points,'s'+k,c,63)}<circle cx="116" cy="${points[6][1]}" r="4" fill="${c}"/></svg></a>`
}).join('')
function tabs(id,labels,render){
 const group=$(id)
 group.innerHTML=labels.map(l=>'<button>'+l+'</button>').join('')
 const select=k=>{
  Array.from(group.children).forEach((el,i)=>el.setAttribute('aria-pressed',i===k))
  render(k)
 }
 Array.from(group.children).forEach((el,i)=>el.onclick=()=>select(i))
 select(0)
 return select
}
let metric=0
function draw(k){
 metric=k
 const w=$('graph').clientWidth, mobile=w<550, h=mobile?230:280
 const v=series(k), c=colors[k], min=Math.min(...v), max=Math.max(...v)
 const pad=mobile?12:42
 const pts=v.map((n,i)=>[pad+i*(w-2*pad)/6,h-45-(n-min)/(max-min)*(h-105)])
 $('graph').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${names[k]} за 2019–2025 годы">
 ${[0,1,2,3,4].map(i=>`<path d="M0 ${40+i*(h-75)/4}h${w}" stroke="#dce6e0" stroke-dasharray="4 4"/>`).join('')}
 ${area(pts,'main',c,h-30)}
 ${pts.map(([x,y],i)=>`<g><title>${2019+i} — ${value(v[i],k)}</title><circle cx="${x}" cy="${y}" r="6" fill="white" stroke="${c}" stroke-width="3"/>
 <text text-anchor="middle" x="${x}" y="${h-7}" style="font-size:${mobile?11:14}px">${2019+i}</text>
 <text text-anchor="middle" x="${Math.max(20,Math.min(w-20,x))}" y="${y-15}" style="font-weight:600;font-size:${mobile?10:15}px">${mobile?fmt(v[i],k===1?0:2):value(v[i],k)}</text></g>`).join('')}</svg>`
 $('insight').textContent=[
 'В 2019 году на цифровые сервисы приходилось 25 копеек из каждых 100 рублей выручки X5. В 2025 году — уже 6 рублей 15 копеек.',
 'За шесть лет число покупок на полную ставку выросло на 20,8 %. В 2020 году оно снизилось, хотя доля цифровых продаж выросла.',
 'Операционная рентабельность достигла максимума в 2023 году. В следующие два года она снижалась и к 2025 году составила 5,33 %.'
 ][k]
}
const showMetric=tabs('metrics',names,draw)
Array.from($('stats').children).forEach((el,i)=>el.onclick=()=>showMetric(i))
window.addEventListener('resize',()=>draw(metric))
function table(id,start,rows){
 $(id).innerHTML='<table><thead><tr><th>Год</th><th>Доля цифровых продаж</th><th>Покупки на ставку</th><th>Рентабельность</th></tr></thead><tbody>'+
 rows.map((r,i)=>'<tr><td>'+(start+i)+'</td>'+r.map((x,k)=>'<td>'+value(x,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
table('table',2019,historyData)
const mean=v=>v.reduce((a,b)=>a+b)/v.length
function fit(k){
 const x=series(0), y=series(k), dx=x.map(a=>a-mean(x))
 const slope=mean(dx.map((d,i)=>d*(y[i]-mean(y))))/mean(dx.map(d=>d*d))
 return [mean(y)-slope*mean(x),slope]
}
const [a,b]=fit(1),[c,d]=fit(2)
const predict=x=>[x,a+b*x,c+d*x]
const growth=(last[0]-historyData[0][0])/6
table('future',2027,[2,3,4,5].map(t=>predict(last[0]+growth*t)))
$('formula').textContent=`При доле D в процентах число покупок на ставку равно ${fmt(a)} + ${fmt(b)} × D. Рентабельность в процентах равна ${fmt(c,4)} + ${fmt(d,4)} × D. Коэффициенты здесь округлены.`
function results(row,skip=0){
 return row.map((n,k)=>`<div><b>${value(n,k)}</b>${['Доля','Покупки на ставку','Рентабельность'][k]}</div>`).slice(skip).join('')
}
$('share').oninput=()=>{
 const x=+$('share').value
 $('percent').textContent=value(x,0)
 $('reg').innerHTML=results(predict(x),1)
}
$('share').oninput()
function simulate(i,j){
 return last.map((n,k)=>n+historyData[i][k]-historyData[i-1][k]+historyData[j][k]-historyData[j-1][k])
}
function update(){
 $('sim').innerHTML='<div class="results">'+results(simulate(+$('first').value,+$('second').value))+'</div>'
}
for(const id of ['first','second']){
 $(id).innerHTML=historyData.slice(1).map((_,i)=>`<option value="${i+1}">${2020+i}</option>`).join('')
 $(id).onchange=update
}
$('first').value=4
$('second').value=6
$('run').onclick=()=>{
 const current=6*$('first').selectedIndex+$('second').selectedIndex
 const next=(current+1+Math.floor(Math.random()*35))%36
 $('first').selectedIndex=Math.floor(next/6)
 $('second').selectedIndex=next%6
 update()
}
update()
// Лист «Проверка», строки 22–23
tabs('errors',['В среднем','Покупки','Рентабельность'],k=>{
 $('bars').innerHTML=[[4.98,4.47,5.49],[5.45,4.08,6.81]].map((v,i)=>`<div><strong>${fmt(v[k])} %</strong>${i?'Имитация':'Регрессия'}<span style="background:${colors[i]};width:${v[k]/7*100}%"></span></div>`).join('')
})
const nav=document.querySelector('nav')
function toggle(open){
 nav.classList.toggle('open',open)
 $('menu').setAttribute('aria-expanded',open)
}
$('menu').onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(e.target!==$('menu'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
function active(){
 const section=Array.from(document.querySelectorAll('section')).filter(el=>el.getBoundingClientRect().top<140).pop()
 for(const link of nav.children)link.classList.toggle('active',link.hash==='#'+(section?.id||'overview'))
}
window.addEventListener('scroll',active)
active()
