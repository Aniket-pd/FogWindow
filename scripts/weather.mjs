// Transport is public S3 over TLS. No AWS account or credentials are used.
import { S3Client,GetObjectCommand } from '@aws-sdk/client-s3'
import { parse } from 'csv-parse/sync'
import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const stations={Delhi:421810,Lucknow:423690,Patna:424920,Bhopal:426670,Jaipur:423480,Prayagraj:424750,Varanasi:424790,Jodhpur:423390}
const client=new S3Client({region:'us-east-1',signer:{sign:async req=>req},credentials:async()=>({accessKeyId:'anonymous',secretAccessKey:'anonymous'})})
const stats={}
for(const [city,id] of Object.entries(stations)){
 const key='2024/'+id+'99999.csv'
 const {Body}=await client.send(new GetObjectCommand({Bucket:'noaa-global-hourly-pds',Key:key}))
 const csv=await Body.transformToString()
 const rows=parse(csv,{columns:true,skip_empty_lines:true})
 const hours=Array.from({length:24},()=>new Map())
 for(const {DATE,VIS,STATION} of rows){
  if(STATION!==id+'99999')throw Error('Unexpected station')
  const local=new Date(Date.parse(DATE+'Z')+330*60000).toISOString()
  if(!/^2024-(01|02|12)/.test(local))continue
  const [m,q]=VIS.split(',')
  if(!/^\d{6}$/.test(m)||+m>=999999||!['1','5'].includes(q))continue
  const h=hours[+local.slice(11,13)],day=local.slice(0,10)
  h.set(day,Math.min(h.get(day)??Infinity,+m))
 }
 stats[city]={key,name:rows[0].NAME,sha256:createHash('sha256').update(csv).digest('hex'),hours:hours.map(h=>[[...h.values()].filter(m=>m<1000).length,h.size])}
 console.log(city,stats[city].hours[7])
}
await writeFile('public/winter.json',JSON.stringify(stats,null,1)+'\n')
