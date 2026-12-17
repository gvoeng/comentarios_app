const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 assert(process.env.CHROME,'Defina CHROME com o caminho do Chrome ou Chromium.')
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true})
 try{
 for(const type of ['legado','novo','erro','cancelado','servidor']){
 const page=await browser.newPage()
 page.setDefaultTimeout(4500)
 const errors=[];page.on('pageerror',err=>errors.push(err.message))
 await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<button id="test">teste</button>'}))
 await page.goto('https://example.test/a')
 await page.evaluate(type=>{
   const item={id:1,comentario:'teste',titulo:'B',tela:'B',seletor:'#test',situacao:'ajustado',rota:{n:10},url:'/b',caminho:'/b'}
   if(type==='servidor'){window.fetch=async()=>({ok:true,json:async()=>({itens:[item],gestor:true})});return}
   window.at='A'
   window.cmrApi={telaAtual:()=>window.at,nomeTela:a=>a,ordem:()=>0,focoPedido:()=>null,ouvir:cb=>cb([item,...Array.from({length:15},(_,n)=>({...item,id:n+2,comentario:'Outro ponto'}))],true),abrirTela:(name,id)=>{window.legacy=[name,id]}}
   if(type!=='legado')Object.assign(window.cmrApi,{mesmaRota:r=>r.n===10,rotaAtual:()=>({n:10}),abrirComentario:async i=>{
     if(type==='cancelado'){window.cancelado=true;return false}
     if(type==='erro')throw Error('Escolha a obra')
     window.at=i.tela;window.target=i.rota.n
     document.getElementById('test').textContent='Tela '+i.tela+' / '+i.id
   }})
 },type)
 await page.addScriptTag({path:path.join(__dirname,'../comentarios.js')})
 await page.click('[data-a=painel]');await page.click('[data-escopo=todas]')
 if(type==='servidor'){await page.waitForSelector('[data-it="1"]');await page.click('[data-ir]');await page.waitForURL('https://example.test/b#cmr-1')}
 else{
 await page.locator('[data-it="1"]').scrollIntoViewIfNeeded()
 const scroll=await page.locator('.cmr-lista').evaluate(el=>el.scrollTop)
 assert(scroll>0)
 await page.click(type==='novo'?'[data-ir="1"]':'[data-it="1"] .cmr-txt')
 if(type==='legado')assert.deepEqual(await page.evaluate(()=>window.legacy),['B',1])
 if(type==='novo'){await page.waitForSelector('[data-pin="1"]');assert.equal(await page.evaluate(()=>window.target),10);assert(await page.isVisible('.cmr-painel'));assert.equal(await page.locator('.cmr-lista').evaluate((el,prev)=>el.scrollTop===Math.min(prev,el.scrollHeight-el.clientHeight),scroll),true);assert(await page.isVisible('[data-escopo=todas].on'));assert.equal(await page.textContent('#test'),'Tela B / 1')
 await page.click('[data-it="2"] .cmr-txt');await page.waitForSelector('[data-it="2"].foco')
 assert.equal(await page.textContent('#test'),'Tela B / 2')
 assert(await page.isVisible('.cmr-painel'))
 await page.click('[data-a=fechar]');assert(!await page.isVisible('.cmr-painel'))}
 if(type==='cancelado'){await page.waitForFunction(()=>window.cancelado);assert(await page.isVisible('.cmr-txt'));assert.equal(await page.evaluate(()=>window.at),'A')}
 if(type==='erro')await page.waitForSelector('text=Escolha a obra')
 }
 assert.deepEqual(errors,[]);console.log(type,'OK');await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
