// All SQL fragments are supplied by callers. URL values are always bound.
export function pageIndex(query,key='page'){
 const raw=query.get(key)||'0';
 if(!/^\d{1,8}$/.test(raw))throw Object.assign(Error('Invalid page'),{status:400});
 return Number(raw);
}
export function readPage(db,query,key,size,columns,from,order,params=[],head=[]){
 const requested=pageIndex(query,key);
 const {count}=db.prepare('SELECT count(*) count '+from).get(...params);
 const total=Math.max(1,Math.ceil(count/size)),index=Math.min(requested,total-1);
 const rows=db.prepare('SELECT '+columns+' '+from+' ORDER BY '+order+' LIMIT ? OFFSET ?').all(...head,...params,size,index*size);
 return {rows,count,total,index};
}
