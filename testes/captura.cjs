const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true})
 try{
  for(const mode of ['pagina','servidor','remover','cancelar','desligado','falha']){
   const page=await browser.newPage({viewport:{width:860,height:620}})
   page.setDefaultTimeout(6000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:`<!doctype html>
    <style>body{margin:0;height:1800px}canvas{display:block;margin-top:500px}
    aside{position:fixed;left:450px;top:220px;background:blue;width:200px;height:200px}</style>
    <canvas width="400" height="320"></canvas><aside data-cmr-privado>Confidencial</aside>`}))
   await page.goto('https://example.test/a')
   await page.evaluate(mode=>{
     window.scrollTo(0,400)
     const g=document.querySelector('canvas').getContext('2d')
     g.fillStyle='#15ac35';g.fillRect(0,0,400,320)
     window.sent=[]
     window.COMENTARIOS={capturaLapis:mode!=='desligado',antesDaCaptura(){if(mode==='falha')throw Error('indisponível')}}
     if(mode==='servidor'){
       window.fetch=async(url,opt={})=>{
         if(opt.method==='POST')sent.push(opt.body instanceof FormData?opt.body.get('imagem').type:JSON.parse(opt.body).acao)
         return {ok:true,json:async()=>({id:1,itens:[],gestor:true})}
       }
     }else window.cmrApi={telaAtual:()=>'A',nomeTela:t=>t,ordem:()=>0,focoPedido:()=>null,
       ouvir:cb=>cb([],true),enviar:async(d,files)=>{sent.push(d.acao,...files.map(f=>f.type));return {}}}
   },mode)
   await page.addScriptTag({path:path.join(__dirname,'../comentarios.js')})
   await page.click('[data-a=lapis]')
   await page.mouse.move(100,170);await page.mouse.down()
   await page.mouse.move(300,170,{steps:10});await page.mouse.up()
   await page.waitForSelector('.cmr-caixa .s:enabled')
   assert.deepEqual(await page.evaluate(()=>sent),[])
   const foto=page.locator('.cmr-caixa .cmr-fotos img')
   if(mode==='falha'||mode==='desligado'){
     assert.equal(await foto.count(),0)
     if(mode==='falha')assert.match(await page.innerText('.cmr-caixa'),/traçado foi mantido/)
   }else{
     const cores=await foto.evaluate(async img=>{
       await img.decode()
       const c=document.createElement('canvas');c.width=860;c.height=620
       const g=c.getContext('2d');g.drawImage(img,0,0)
       return [[150,140],[150,170],[550,300]].map(([x,y])=>[...g.getImageData(x,y,1,1).data].slice(0,3))
     })
     assert.deepEqual(cores,[[21,172,53],[194,65,12],[203,213,225]])
     if(mode==='remover')await page.click('.cmr-caixa .cmr-fotos button')
   }
   await page.fill('.cmr-caixa textarea','Teste')
   if(mode==='cancelar')await page.click('.cmr-caixa .c')
   else await page.click('.cmr-caixa .s')
   const expected=mode==='cancelar'?[]:['pagina','servidor'].includes(mode)?['novo','image/png']:['novo']
   await page.waitForFunction(n=>sent.length===n,expected.length)
   assert.deepEqual(await page.evaluate(()=>sent),expected)
   assert.deepEqual(errors,[])
   console.log('OK',mode)
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
