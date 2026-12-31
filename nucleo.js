/* Contas, prazos e textos: funções puras, sem tela. */
const CATR=['Repasse de parceria','Doação','Mensalidade ou contribuição','Rendimento de aplicação','Venda ou evento','Outras receitas'];
const CATD=['Alimentação','Pessoal e encargos','Água, luz e internet','Aluguel','Material de limpeza e higiene','Medicamentos e saúde','Manutenção e reparos','Combustível e transporte','Serviços de terceiros','Material de consumo','Equipamentos e bens','Tarifas bancárias','Impostos e taxas','Devolução de saldo','Outras despesas'];
const r2=v=>Math.round((+v||0)*100)/100;
const num=s=>{if(typeof s==='number')return r2(s);s=String(s??'').replace(/[^\d,.-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return r2(s)};
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),brl=v=>BRL.format(r2(v));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>iso(new Date()),D=s=>{const[y,m,d]=s.split('-');return new Date(+y,m-1,+d)};
const fd=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'';
const mais=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const maisMes=(s,n)=>{const d=D(s),dia=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(dia,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)};
const dias=(a,b)=>Math.round((D(b)-D(a))/864e5);
const soma=(L,f=l=>l.valor)=>r2(L.reduce((t,l)=>t+(+f(l)||0),0));
function docOk(s){const n=String(s||'').replace(/\D/g,'');if(!n)return true;if(/^(\d)\1+$/.test(n))return false;
 const dv=(b,p)=>{const r=[...b].reduce((t,c,i)=>t+c*p[i],0)%11;return r<2?0:11-r};
 if(n.length===11)return dv(n.slice(0,9),[10,9,8,7,6,5,4,3,2])==n[9]&&dv(n.slice(0,10),[11,10,9,8,7,6,5,4,3,2])==n[10];
 if(n.length===14)return dv(n.slice(0,12),[5,4,3,2,9,8,7,6,5,4,3,2])==n[12]&&dv(n.slice(0,13),[6,5,4,3,2,9,8,7,6,5,4,3,2])==n[13];return false}
function saldoConta(c,lancs,ate){let s=+c.saldoIni||0;for(const l of lancs){if(!l.pago||(c.dataIni&&l.pago<c.dataIni)||(ate&&l.pago>ate))continue;
 if(l.contaId===c.id)s+=l.tipo==='receita'?l.valor:-l.valor;if(l.tipo==='transferencia'&&l.contaDest===c.id)s+=l.valor}return r2(s)}
function finParceria(p,lancs){const L=lancs.filter(l=>l.parceriaId===p.id&&l.tipo!=='transferencia'),P=L.filter(l=>l.pago),R=P.filter(l=>l.tipo==='receita'),X=P.filter(l=>l.tipo==='despesa');
 const repassado=soma(R.filter(l=>l.cat==='Repasse de parceria')),rendimento=soma(R.filter(l=>l.cat==='Rendimento de aplicação')),devolvido=soma(X.filter(l=>l.cat==='Devolução de saldo'));
 const G=X.filter(l=>l.cat!=='Devolução de saldo'),executado=soma(G);
 return{receitas:R,despesas:G,repassado,rendimento,outras:r2(soma(R)-repassado-rendimento),devolvido,executado,saldo:r2(soma(R)-soma(X)),aPagar:soma(L.filter(l=>!l.pago&&l.tipo==='despesa')),
  itens:(p.itens||[]).map(i=>{const e=soma(G.filter(l=>l.itemId===i.id));return{...i,exec:e,saldo:r2(i.previsto-e)}}),semItem:soma(G.filter(l=>!(p.itens||[]).some(i=>i.id===l.itemId)))}}
/* Prazos: Decreto de Vilhena 59.646/2023, art. 60 (anual) e art. 66 (final); trimestral quando o plano de trabalho prevê. */
const FER=['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25'];
function diaUtil(ano,mes,n){const d=new Date(ano,mes,0);while(n>0){d.setDate(d.getDate()+1);if(d.getDay()%6&&!FER.includes(iso(d).slice(5)))n--}return iso(d)}
function trimestres(p){const R=[],ini=p.liberacao||p.inicio;if(p.trimestral&&ini&&p.fim)for(let k=1;;k++){let f=mais(maisMes(ini,3*k),-1);const u=f>=p.fim;if(u)f=p.fim;R.push({k:'tri'+k,nome:k+'º trimestre',ini:maisMes(ini,3*(k-1)),fim:f});if(u)break}return R}
function prazosParceria(p){const R=[];if(!p.fim)return R;const ini=p.liberacao||p.inicio;
 if(p.trimestral&&ini)for(let k=1;;k++){let f=mais(maisMes(ini,3*k),-1);const ult=f>=p.fim;if(ult)f=p.fim;const d=D(f);R.push({k:'tri'+k,nome:'Prestação de contas do '+k+'º trimestre',data:diaUtil(d.getFullYear(),d.getMonth()+1,15),base:'Plano de trabalho: até o 15º dia útil do mês seguinte ao trimestre. Só feriados nacionais descontados'});if(ult)break}
 if(ini&&p.fim>=maisMes(ini,12)){let k=1;for(;;){const f=mais(maisMes(ini,12*k),-1);if(f>=p.fim)break;R.push({k:'anual'+k,nome:'Prestação de contas anual, '+k+'º período',data:mais(f,30),base:'Dec. 59.646/2023, art. 60, § 1º'});k++}}
 const n=+p.prazoFinal||30;R.push({k:'objeto',nome:'Prestação de contas final',data:mais(p.fim,n),base:n===30?'Até 30 dias do fim da vigência. Dec. 59.646/2023, art. 66, I':'Até '+n+' dias do fim da vigência, prazo informado no cadastro'});
 if(p.notifFin)R.push({k:'financeiro',nome:'Relatório final de execução financeira',data:mais(p.notifFin,60),base:'Dec. 59.646/2023, art. 66, II'});
 return R.map(x=>({...x,feito:(p.entregas||{})[x.k]||''})).sort((a,b)=>a.data<b.data?-1:1)}
const CHK=[['Para assinar o termo',[['plano','Plano de trabalho aprovado'],['cert','Certidões e documentos da entidade em dia'],['conta','Conta bancária específica aberta'],['termo','Termo assinado'],['publ','Extrato do termo publicado']]],
['Durante a execução',[['nota','Notas e recibos no nome da associação, com número da parceria'],['banco','Pagamentos feitos pela conta específica'],['prova','Listas de presença, fotos e registros das atividades (art. 56, III)']]],
['Na prestação de contas',[['metas','Demonstração do alcance das metas (art. 56, I)'],['acoes','Descrição das ações realizadas (art. 56, II)'],['contr','Comprovação da contrapartida, se houver (art. 56, IV)'],['extr','Extrato da conta específica (art. 57, III)'],['bens','Relação de bens adquiridos, se houver (art. 57, V)'],['saldo','Comprovante de devolução do saldo, se houver (art. 57, II)']]]];
function lerOFX(t){const g=(b,k)=>(b.match(new RegExp('<'+k+'>([^<\\r\\n]*)','i'))||[])[1]?.trim()||'';
 return t.split(/<STMTTRN>/i).slice(1).map(b=>{b=b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];const d=g(b,'DTPOSTED'),raw=g(b,'TRNAMT'),v=raw.includes(',')?num(raw):r2(raw);return{fitid:g(b,'FITID'),data:d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8),valor:Math.abs(v),tipo:v<0?'despesa':'receita',desc:g(b,'MEMO')||g(b,'NAME')||'Movimento do extrato'}}).filter(x=>x.valor&&/^\d{4}-\d\d-\d\d$/.test(x.data))}
function casar(ext,lancs,contaId){const uso=new Set(),ja=new Set(lancs.filter(l=>l.contaId===contaId||l.contaDest===contaId).flatMap(l=>[l.fitid,l.fitidDest]).filter(Boolean));
 return ext.map(e=>{if(e.fitid&&ja.has(e.fitid))return{...e,st:'repetido'};
 const c=lancs.filter(l=>!uso.has(l.id)&&l.pago&&Math.abs(l.valor-e.valor)<.005&&Math.abs(dias(l.pago,e.data))<=5&&((l.contaId===contaId&&!l.conc&&(l.tipo===e.tipo||(l.tipo==='transferencia'&&e.tipo==='despesa')))||(l.contaDest===contaId&&!l.concDest&&e.tipo==='receita'&&l.tipo==='transferencia'))).sort((a,b)=>Math.abs(dias(a.pago,e.data))-Math.abs(dias(b.pago,e.data)))[0];
 if(c){uso.add(c.id);return{...e,st:'achou',id:c.id}}return{...e,st:'novo'}})}
function extenso(v){v=r2(v);const U=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],Z=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],C=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
 const t=n=>{if(n===100)return'cem';const p=[];if(n>=100)p.push(C[n/100|0]);n%=100;if(n>=20){p.push(Z[n/10|0]);if(n%10)p.push(U[n%10])}else if(n)p.push(U[n]);return p.join(' e ')};
 const i=Math.floor(v),c=Math.round((v-i)*100),mi=i/1e6|0,ml=(i%1e6)/1e3|0,r=i%1e3,p=[];if(mi)p.push(t(mi)+(mi>1?' milhões':' milhão'));if(ml)p.push(ml===1?'mil':t(ml)+' mil');if(r)p.push(t(r));
 let s=p.length>1?p.slice(0,-1).join(', ')+((r&&(r<=100||r%100===0))||!r?' e ':' ')+p.at(-1):p[0]||'';if(i)s+=(mi&&!ml&&!r?' de':'')+(i===1?' real':' reais');if(c)s+=(i?' e ':'')+t(c)+(c===1?' centavo':' centavos');return s||'zero real'}
if(typeof module!=='undefined')module.exports={num,mais,maisMes,docOk,saldoConta,finParceria,prazosParceria,lerOFX,casar,extenso,dias};
