// Times are minutes from midnight on the scheduled arrival day in India.
export function minutes(value) {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('time')
  return +value.slice(0,2)*60 + +value.slice(3)
}
export function clock(m,hi=false){
  const d=Math.floor(m/1440), t=m-1440*d
  return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(d===0?'':d===1?(hi?' कल':' (+1 day)'):d===-1?(hi?' पिछले दिन':' (previous day)'):' (+'+d+'d)')
}
export function decision(aws,{arrival,departure,day,delay,transfer,assist,confirmed}){
  if(![0,1].includes(day)||![delay,transfer].every(Number.isSafeInteger)||delay<0||delay>720||transfer<1||transfer>360)throw Error('range')
  const base=minutes(arrival), leave=minutes(departure)+day*1440
  if(leave<=base||leave>base+1440)throw Error('order')
  const eta=base+delay, reserve=5, cutoff=leave-transfer-reserve, slack=cutoff-eta
  const pending=assist&&!confirmed
  const res=aws.isAuthorized({
    principal:{type:'Planner',id:'device'}, action:{type:'Action',id:'recommend'},
    resource:{type:'Transfer',id:'connection'}, entities:[],
    context:{slack,needsHelp:assist,helpConfirmed:confirmed},
    policies:{staticPolicies:policy}
  })
  if(res.type!=='success'||res.response.diagnostics.errors.length)throw Error('cedar')
  const allowed=res.response.decision==='allow'
  return {base,eta,leave,cutoff,reserve,slack,pending,allowed,decision:res.response.decision,
    state:slack<0?'miss':pending?'pending':!allowed?'tight':'fits'}
}
export const policy=`permit(principal == Planner::"device", action == Action::"recommend", resource is Transfer)
when { context.slack >= 10 };
forbid(principal, action == Action::"recommend", resource)
when { context.needsHelp && !context.helpConfirmed };`
