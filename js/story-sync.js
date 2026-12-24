/* Ricordi del primo regalo: operazioni idempotenti e sincronizzazione per ricordo.
 * Il documento originale storySections rimane intatto come recupero dei dati v1.
 */
(function(root,factory){
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.EmmaStorySync=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    const FIELDS=['image','title','description'];
    const copy=value=>JSON.parse(JSON.stringify(value));
    function normalize(sections){
        const used=new Set();
        return (Array.isArray(sections)?sections:[]).filter(s=>s&&typeof s==='object').map((s,i)=>{
            let id=String(s.id||'legacy-story-'+i).slice(0,200);
            if(used.has(id))id=id.slice(0,180)+'-legacy-'+i;
            used.add(id);
            return {id,image:typeof s.image==='string'?s.image:'',title:typeof s.title==='string'?s.title:'',description:typeof s.description==='string'?s.description:''};
        });
    }
    function diff(previous,next){
        const old=normalize(previous),fresh=normalize(next),byId=new Map(old.map(s=>[s.id,s])),newIds=new Set(fresh.map(s=>s.id)),ops=[];
        for(const s of old)if(!newIds.has(s.id))ops.push({kind:'remove',id:s.id});
        for(const s of fresh){
            const before=byId.get(s.id);
            if(!before){ops.push({kind:'add',item:s});continue;}
            const values={};
            for(const field of FIELDS)if(s[field]!==before[field])values[field]=s[field];
            if(Object.keys(values).length)ops.push({kind:'patch',id:s.id,values});
        }
        const natural=old.filter(s=>newIds.has(s.id)).map(s=>s.id).concat(fresh.filter(s=>!byId.has(s.id)).map(s=>s.id));
        const ids=fresh.map(s=>s.id);
        if(natural.join('\0')!==ids.join('\0'))ops.push({kind:'order',ids});
        return ops;
    }
    function apply(base,operations){
        let rows=normalize(base);
        for(const op of operations||[]){
            if(!op||!op.kind)continue;
            if(op.kind==='add'&&op.item){
                const item=normalize([op.item])[0];
                if(item&&!rows.some(s=>s.id===item.id))rows.push(item);
            }else if(op.kind==='patch'){
                const item=rows.find(s=>s.id===op.id);
                if(item)for(const field of FIELDS)if(typeof op.values?.[field]==='string')item[field]=op.values[field];
            }else if(op.kind==='remove'){
                rows=rows.filter(s=>s.id!==op.id);
            }else if(op.kind==='order'&&Array.isArray(op.ids)){
                const ordered=[],byId=new Map(rows.map(s=>[s.id,s]));
                for(const id of op.ids)if(byId.has(id)){ordered.push(byId.get(id));byId.delete(id);}
                rows=ordered.concat([...byId.values()]); // gli altri ricordi aggiunti da un altro dispositivo non spariscono
            }
        }
        return rows;
    }
    // Compatta soltanto la coda non ancora inviata; non modificare un lotto in volo.
    function compact(ops){
        const result=[];
        for(const raw of ops){
            const op=copy(raw),last=result.at(-1);
            if(op.kind==='patch'&&last?.kind==='patch'&&last.id===op.id)last.values={...last.values,...op.values};
            else if(op.kind==='patch'&&last?.kind==='add'&&last.item.id===op.id)last.item={...last.item,...op.values};
            else if(op.kind==='order'&&last?.kind==='order')result[result.length-1]=op;
            else result.push(op);
        }
        return result;
    }
    function chooseJournal(a,b){
        const valid=x=>x&&x.format===2&&Array.isArray(x.sections)&&Array.isArray(x.pending)&&Number.isFinite(x.savedAt);
        if(!valid(a))return valid(b)?b:null;
        return valid(b)&&b.savedAt>=a.savedAt?b:a;
    }
    function createCloudStore(db){
        const collection=db.collection('loveGiftShared'),legacy=collection.doc('storySections'),manifest=collection.doc('storySections_v2');
        const itemRef=id=>collection.doc('storySection_v2_'+encodeURIComponent(id));
        const readIds=data=>{
            if(data?.format!==2||!Array.isArray(data.ids))throw Error('Indice dei ricordi non valido.');
            if(data.ids.some(id=>typeof id!=='string'||!id||id.length>200)||new Set(data.ids).size!==data.ids.length)throw Error('Indice dei ricordi incompleto.');
            return data.ids.slice();
        };
        // Il manifest cambia in ogni transazione: doppia lettura, per non
        // mostrare una lista parziale se un dispositivo modifica i ricordi contemporaneamente.
        async function read(){
            for(let attempt=0;attempt<3;attempt++){
                const meta=await manifest.get({source:'server'});
                if(!meta.exists){
                    const old=await legacy.get({source:'server'});
                    const check=await manifest.get({source:'server'});
                    if(check.exists)continue;
                    return {exists:old.exists,format:1,sections:normalize(old.data()?.sections),revision:0};
                }
                const data=meta.data(),ids=readIds(data);
                const docs=await Promise.all(ids.map(id=>itemRef(id).get({source:'server'})));
                const check=await manifest.get({source:'server'});
                if(!check.exists||check.data().revision!==data.revision)continue;
                if(docs.some(doc=>!doc.exists))throw Error('Un ricordo non è disponibile: non sovrascrivo la copia locale.');
                return {exists:true,format:2,sections:normalize(docs.map((doc,i)=>({...doc.data(),id:ids[i]}))),revision:data.revision};
            }
            throw Error('Ricordi in aggiornamento: riprovo.');
        }
        async function commit(operations){
            if(!operations.length)return;
            return db.runTransaction(async tx=>{
                const meta=await tx.get(manifest),migrating=!meta.exists;
                let rows=[],revision=0;
                // Importazione al primo salvataggio reale, non all'apertura della pagina:
                // la versione originale resta intatta e recuperabile.
                if(migrating){
                    const old=await tx.get(legacy);
                    rows=normalize(old.data()?.sections);
                }else{
                    const data=meta.data(),ids=readIds(data);
                    revision=Number(data.revision)||0;
                    const touched=new Set(operations.filter(o=>o.kind==='patch'||o.kind==='add').map(o=>o.kind==='add'?o.item.id:o.id));
                    const toRead=ids.filter(id=>touched.has(id));
                    const docs=await Promise.all(toRead.map(id=>tx.get(itemRef(id))));
                    if(docs.some(doc=>!doc.exists))throw Error('Un ricordo non è disponibile: salvataggio rimandato.');
                    const fetched=new Map(toRead.map((id,i)=>[id,{...docs[i].data(),id}]));
                    rows=ids.map(id=>fetched.get(id)||{id});
                }
                const original=normalize(rows),next=apply(original,operations);
                const oldById=new Map(original.map(s=>[s.id,s])),nextIds=new Set(next.map(s=>s.id));
                const affected=new Set(operations.filter(o=>o.kind==='patch'||o.kind==='add').map(o=>o.kind==='add'?o.item.id:o.id));
                const writes=next.filter(s=>migrating||affected.has(s.id)&&JSON.stringify(oldById.get(s.id))!==JSON.stringify(s));
                const deleted=migrating?[]:original.filter(s=>!nextIds.has(s.id));
                if(writes.length+deleted.length+1>480)throw Error('Troppe modifiche contemporaneamente. Riprova in piccoli gruppi.');
                for(const s of writes){
                    // Ogni foto vive in un documento separato: non si raggiunge
                    // più il limite del documento unico dopo pochi ricordi.
                    if(JSON.stringify(s).length>850000)throw Error('Foto troppo grande: scegli un’immagine più piccola.');
                    tx.set(itemRef(s.id),s);
                }
                for(const s of deleted)tx.delete(itemRef(s.id));
                tx.set(manifest,{format:2,ids:next.map(s=>s.id),revision:revision+1,updatedAt:Date.now()});
                return revision+1;
            });
        }
        function subscribe(onChange,onError){
            const handler=snap=>{
                if(snap.metadata?.hasPendingWrites||snap.metadata?.fromCache)return;
                onChange();
            };
            const a=manifest.onSnapshot({includeMetadataChanges:true},handler,onError);
            const b=legacy.onSnapshot({includeMetadataChanges:true},handler,onError);
            return ()=>{a();b();};
        }
        return {read,commit,subscribe};
    }
    return {normalize,diff,apply,compact,chooseJournal,createCloudStore};
});
