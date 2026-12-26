import Papa from "papaparse";
import CopyButton from "@/components/CopyButton";
import { CSV_FORMULA_START } from "@/lib/csvFormula";
import { isObject } from "@/lib/structuredData";
import type { SocialResult } from "@/lib/social";

function records(data:unknown):unknown[] {
  if(Array.isArray(data))return data;
  if(isObject(data)){
    for(const key of ["items","results","posts","videos","comments","transcript","segments","data"]){
      if(Array.isArray(data[key]))return data[key];
    }
    return [data];
  }
  return data===null?[]:[data];
}
const text=(value:unknown)=>typeof value==="string"?value:typeof value==="number"||typeof value==="boolean"?String(value):JSON.stringify(value);
function source(value:unknown):string|null{
  if(typeof value!=="string")return null;
  try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
export function SocialResults({result}:{result:SocialResult}){
  const rows=records(result.data);
  const csv=Papa.unparse({fields:["Result","Data"],data:rows.map((row,index)=>[index+1,text(row)])},{escapeFormulae:CSV_FORMULA_START});
  const json=JSON.stringify(result.data,null,2);
  return <section aria-label="Social results" className="mt-4 min-w-0 rounded-md border border-border bg-background p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-mono text-sm font-bold text-foreground">Results</h3>
        <p className="text-xs text-muted-foreground">{result.platform} · {result.endpoint} · {result.cached?"Cached":"Provider response"}</p></div>
      <div className="flex flex-wrap gap-2">
        <CopyButton value={json} label="Copy results JSON" showLabel variant="outline" className="h-11"/>
        <CopyButton value={rows.length?csv:""} label="Copy results CSV" showLabel variant="outline" className="h-11"/>
      </div>
    </div>
    <p role="status" className="mt-2 text-sm text-muted-foreground">{rows.length?rows.length+" returned items.": "No results returned."}</p>
    <div className="mt-3 max-h-96 space-y-2 overflow-y-auto">
      {rows.slice(0,50).map((row,index)=>{
        const item=isObject(row)?row:null;
        const heading=item?text(item.title??item.caption??item.name??item.handle??item.text??"Result "+(index+1)):"Result "+(index+1);
        const url=item?source(item.url??item.link??item.permalink):null;
        return <article key={index} className="min-w-0 rounded-md border border-border bg-card p-3">
          <h4 className="break-words text-sm font-medium text-foreground [overflow-wrap:anywhere]">{heading.slice(0,300)}</h4>
          {item?<dl className="mt-2 grid gap-2 sm:grid-cols-2">
            {Object.entries(item).filter(([key,value])=>!["url","link","permalink","title","caption","name","handle","text"].includes(key)&&(typeof value==="string"||typeof value==="number"||typeof value==="boolean")).slice(0,12).map(([key,value])=><div key={key} className="min-w-0">
              <dt className="break-all text-xs text-muted-foreground">{key}</dt><dd className="break-words text-xs text-foreground [overflow-wrap:anywhere]">{text(value).slice(0,500)}</dd>
            </div>)}
          </dl>:<p className="mt-2 break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{text(row).slice(0,500)}</p>}
          {url&&<a className="mt-2 inline-flex min-h-11 items-center text-xs text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={url} target="_blank" rel="noopener noreferrer">Open source</a>}
        </article>;
      })}
      {rows.length>50&&<p className="text-xs text-muted-foreground">Showing the first 50 items. Copy JSON or CSV for the full response.</p>}
    </div>
    <details className="mt-3 border-t border-border pt-2"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Raw JSON response</summary>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words font-mono text-xs [overflow-wrap:anywhere]">{json}</pre>
    </details>
  </section>;
}
