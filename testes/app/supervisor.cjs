const fs = require('node:fs')
const entrada = require('node:readline').createInterface({input:fs.createReadStream(null,{fd:0})})
const responder = v => fs.writeSync(1,JSON.stringify(v)+String.fromCharCode(10))
const pronto = () => responder({evento:'pronto',r:'4.4'})
const demora = Number(process.env.SUPERVISOR_DEMORA ?? 0)
if(demora) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,demora)
pronto()
entrada.on('line', linha=>{
  const {pedido,blocos,aPartirDe} = JSON.parse(linha)
  for(const b of blocos) {
    if(b.r==='parar') return process.exit(3)
    if(b.r==='travar') return
    if(b.r==='quit') {
      const erros=[{linha:1,mensagem:'encerrou'}]
      responder({pedido,evento:'bloco',id:b.id,sessaoPerdida:true,resultado:{status:'erro',saida:[],avisos:[],graficos:[],erros}})
      responder({evento:'fim',pedido})
      responder({evento:'reabrindo'})
      return pronto()
    }
    const resultado = {
      status:'ok',saida:[aPartirDe??'inicio',String(process.pid),process.env.LANGUAGE,process.env.LC_ALL,JSON.stringify(b.medida)],
      avisos:[],erros:[],graficos:['.rdarter/figuras/'+b.id+'-1.png']
    }
    responder({pedido:pedido-1,evento:'bloco',id:b.id,resultado})
    responder({pedido,evento:'bloco',id:b.id,resultado})
  }
  responder({evento:'fim',pedido})
})
