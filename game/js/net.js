// Sambungan lokal: HP tuan rumah menjalankan server kecil (di APK), teman tersambung lewat WiFi/hotspot yang sama.
export const NET={on:false,host:false,id:0,ws:null,peers:new Map(),h:{},
  join(url){return new Promise((ok,no)=>{let ws;try{ws=new WebSocket(url)}catch(e){return no(e)}const to=setTimeout(()=>{ws.close();no(new Error('waktu habis'))},5000);
    ws.onmessage=m=>{const s=String(m.data),i=s.indexOf('|'),f=+s.slice(0,i);let o;try{o=JSON.parse(s.slice(i+1))}catch{return}
      if(f===0){if(o.t==='hi'){clearTimeout(to);this.ws=ws;this.on=true;this.id=o.id;this.host=o.host;ok(o)}else if(o.t==='full'){clearTimeout(to);no(new Error('ruang belum dibuka atau sudah penuh'))}else if(o.t==='left'){this.peers.delete(o.id);this.h.left?.(o.id,o.host)}else if(o.t==='join')this.h.join?.(o.id);return}
      this.h[o.t]?.(o,f)};
    ws.onerror=()=>{clearTimeout(to);no(new Error('tidak tersambung'))};ws.onclose=()=>{if(this.ws===ws){this.ws=null;const was=this.on;this.on=false;this.host=false;if(was)this.h.closed?.()}}})},
  send(o){if(this.on&&this.ws?.readyState===1)this.ws.send(JSON.stringify(o))},
  leave(){const w=this.ws;this.ws=null;this.on=false;this.host=false;this.peers.clear();w?.close()}
};
