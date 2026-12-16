(()=>{
'use strict'
const root=document.getElementById('lm-agents')
const el=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
const samples=[
 ['What did I promise to send this week?','search_messages',[
 ['Maya · Thursday','Send the revised kitchen floor plan.','You to Maya · Monday','I’ll send you the revised kitchen floor plan on Thursday.'],
 ['Jules · Friday','Share the final tile estimate before noon.','You to Jules · Tuesday','I’ll get you the final tile estimate before noon Friday.']]],
 ['Which unread texts need a reply?','get_unread_messages',[
 ['Sam · Site visit','Confirm whether 8 AM tomorrow works.','Sam · 9:12 AM','Can you meet at the site at 8 tomorrow?'],
 ['Maya · Cabinets','Choose oak or walnut for the upper cabinets.','Maya · 9:25 AM','Going with oak or walnut for the uppers?']]],
 ['Who sent the latest estimate PDF?','find_attachments',[
 ['Jules · Tuesday, 3:18 PM','Tile estimate v3.pdf is the most recent match.','Jules · Tuesday, 3:18 PM','Updated totals attached. · Tile estimate v3.pdf'],
 ['Attachment access required','This example uses filenames. No PDF was opened.','Jules · Monday, 1:20 PM','First pass. · Tile estimate v2.pdf']]],
 ['Did Friday’s walkthrough move?','Local Mail + Local Messages',[
 ['Yes · Friday at 10:30 AM','Maya moved it from 9 AM in a later text.','Local Mail · Tuesday, 3:18 PM','Maya · Friday’s walkthrough is at 9 AM at the lake cabin.'],
 ['Location unchanged','Meet at the lake cabin. No calendar event was changed.','Local Messages · Thursday, 4:10 PM','Maya · Let’s move tomorrow’s walkthrough to 10:30 AM. Same place.']]]
]
let n=0
const clients=[
 ['Codex','6 tools verified','Codex listed the six standard tools with attachments off. This check read no conversations.','In Settings → MCP, select Codex. Choose Copy setup prompt and paste it into Codex on this Mac. It checks for an existing connection before registering the app. No server URL or API key is needed here.'],
 ['Claude Code','Setup tested','We tested registration and conflict detection with an isolated Claude Code profile. We did not send a model prompt to Claude.','In Settings → MCP, select Claude Code. Choose Copy setup prompt and paste it into Claude Code on this Mac. The prompt checks the command-line tool and the app’s registration. No server URL or API key is needed here.'],
 ['VS Code','Docs only','VS Code documents HTTP MCP servers with authorization headers. A Local Messages connection still needs testing in VS Code.','Use a local VS Code session and an HTTP entry in the user MCP configuration. Use a protected input for the bearer header. This is a proposed setup.'],
 ['Gemini CLI','Docs only','Gemini CLI documents Streamable HTTP and custom headers. A Local Messages connection still needs testing in Gemini CLI.','Use the httpUrl option in Gemini CLI’s MCP settings and configure a private Authorization header. This is a proposed setup.'],
 ['Zed','Docs only','Zed documents MCP URLs and bearer headers. A Local Messages connection still needs testing in Zed.','In Zed’s MCP server settings, use the server URL below and a private Authorization header. This is a proposed setup.']
]
for(const panel of all('[data-select]')){
 clients.forEach((row,index)=>{
  const btn=document.createElement('button')
  btn.textContent=row[0]
  btn.onclick=()=>{choose(index)}
  panel.append(btn)
 })
}
function choose(i){
 const [name,status,why,guide]=clients[i]
 for(const panel of all('[data-select]'))Array.from(panel.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 el('[data-status]').textContent=status
 el('[data-why]').textContent=why
 el('[data-client-heading]').textContent='Configure '+name
 el('[data-client-guide]').textContent=guide
 el('[data-prompt-guide]').hidden=i>=2
 el('[data-http-address]').hidden=i<2
 el('[data-client-proof]').textContent=why
 el('.clients .link').textContent=name+' setup →'
}
let cache='all',route='codex',stage='calendar'
const edits=new Map(),completed=new Set()
const names=['calendar','reply','form']
const toolNames={calendar:'Calendar',reply:'Reply',form:'Visitor form'}
const replies={
 all:'Hi Maya, Friday at 10:30 AM works for me. I’ll bring the visitor form to Gate 2. See you at the cabin!',
 mail:'Hi Maya, is Friday at 9 AM at the lake cabin still good? I’ll bring the visitor form to Gate 2.',
 texts:'Friday at 10:30 AM works for me. Can you remind me where we’re meeting?'
}
function buttons(){
 const done=name=>completed.has(cache+':'+name)
 const ready=names.filter(done).length
 const missing=cache==='texts'&&stage!=='reply'
 const btn=el('[data-commit]')
 const remaining=names.find(name=>!done(name))
 const blank=all('[data-panel="'+stage+'"] [data-edit]').some(field=>!field.value.trim())
 all('.toolnav button').forEach(b=>b.classList.toggle('done',done(b.dataset.tool)))
 btn.disabled=missing||blank||ready===3
 btn.textContent=ready===3?'All three ready':missing?'Email needed':done(stage)?'Review '+toolNames[remaining].toLowerCase()+' →':{calendar:'Add to demo calendar',reply:'Save draft',form:'Save filled form'}[stage]
 const state=el('[data-count]')
 state.textContent=blank?(stage==='reply'?'Enter a reply':'Complete all fields'):ready===3?'3 of 3 saved in demo':done(stage)?{calendar:'Event added',reply:'Draft saved',form:'Form saved'}[stage]+' · '+ready+' of 3':ready+' of 3 saved'
}
function step(next,show=false){
 stage=names.includes(next)?next:'calendar'
 const original=cache==='mail', texts=cache==='texts'
 const time=original?'9:00 AM':'10:30 AM'
 all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(stage===b.dataset.tool)))
 all('[data-panel]').forEach(panel=>panel.hidden=panel.dataset.panel!==stage)
 el('.filelink').hidden=texts
 el('[data-date]').textContent=texts?'Friday':'Friday, June 18'
 el('[data-location]').textContent=texts?'Location unknown':'Lake cabin · Gate 2'
 el('[data-duration]').textContent=texts?'Duration unknown':original?'9:00 – 9:30 AM':'10:30 – 11:00 AM'
 el('[data-tile]').hidden=texts
 el('[data-envelope]').hidden=texts
 el('[data-draft-heading]').textContent=texts?'Draft text to Maya':'Re: Friday’s walkthrough'
 el('[data-ticket]').hidden=texts
 el('[data-unavailable]').hidden=!texts
 el('[data-form-time]').textContent='June 18 · '+time
 const defaults={body:replies[cache],visitor:'Alex Morgan',host:'Maya Chen',reason:'Cabin walkthrough'}
 all('[data-edit]').forEach(field=>field.value=edits.get(cache+':'+field.dataset.edit)??defaults[field.dataset.edit])
 buttons()
 if(show)el('.local-show .conclusion').scrollIntoView({block:'nearest'})
}
const evidence=all('.local-show .evidence').map(node=>[node.querySelector('time').textContent,node.querySelector('p').textContent])
function offline(mode,provider){
 cache=['all','mail','texts'].includes(mode)?mode:'all'
 route=provider==='studio'?'studio':'codex'
 all('[data-cache]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cache===cache)))
 all('[data-route]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.route===route)))
 all('.local-show .evidence').forEach((node,i)=>{
  const missing=cache===(i===0?'texts':'mail')
  node.classList.toggle('inactive',missing)
  node.querySelector('time').textContent=missing?'Unavailable offline':evidence[i][0]
  node.querySelector('p').textContent=missing?(i===0?'No invitation saved on this Mac.':'No texts saved on this Mac.'):evidence[i][1]
 })
 el('[data-context]').textContent=cache==='all'?'Maya’s text moves the visit from 9 to 10:30 AM.':cache==='mail'?'Only the original 9 AM invitation is saved.':'The location and visitor form are in the missing email.'
 const studio=route==='studio'
 el('[data-model-title]').textContent=studio?'Load a model in LM Studio':'Run the model in Ollama'
 el('[data-model-copy]').textContent=studio?'Choose a downloaded model with tool support. Keep the chat local and turn off any plugins that use the internet.':'Choose an installed model that supports tools. Disable Ollama’s cloud features and web search. In Codex CLI, select Ollama with --oss --local-provider ollama.'
 el('[data-host-title]').textContent=studio?'Connect LM Studio to Messages':'Connect Codex to Messages'
 el('[data-host-copy]').textContent=studio?'In LM Studio, add the local MCP address and private token to your client configuration. Leave attachments off.':'In Local Messages → Settings → MCP, choose Codex. Use Terminal → Copy setup command and run it on this Mac. Leave attachments off.'
}
all('[data-cache]').forEach(b=>b.onclick=()=>{offline(b.dataset.cache,route);step(stage)})
all('[data-route]').forEach(b=>b.onclick=()=>{offline(cache,b.dataset.route)})
all('[data-tool]').forEach(b=>b.onclick=()=>{step(b.dataset.tool,true)})
all('[data-edit]').forEach(field=>field.oninput=()=>{
 edits.set(cache+':'+field.dataset.edit,field.value)
 completed.delete(cache+':'+stage)
 buttons()
})
el('[data-commit]').onclick=()=>{
 const key=cache+':'+stage
 if(completed.has(key)){
  const remaining=names.find(name=>!completed.has(cache+':'+name))
  if(remaining)step(remaining,true)
 }else{
  completed.add(key)
  buttons()
 }
}
el('[data-restart]').onclick=()=>{edits.clear();completed.clear();offline('all',route);step('calendar')}
function proof(open){
 el('.source').hidden=!open
 el('[data-source]').setAttribute('aria-expanded',String(open))
 el('[data-source]').textContent=open?'Hide sample messages ↑':'View 2 sample messages ↓'
}
function example(idx){
 n=idx
 const [q,tool,rows]=samples[n]
 all('[data-case]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)))
 el('.cmd span').textContent=q
 el('.toolsline').textContent=n===3?'Two servers · Concept demo':'local-messages · '+tool
 el('.terminal .termbar span').textContent=n===3?'Mail + Messages':'Local Messages'
 el('.answer').replaceChildren()
 el('.source').replaceChildren()
 for(const [name,answer,author,text] of rows){
  const p=document.createElement('p'),b=document.createElement('b')
  b.textContent=name;p.append(b,document.createElement('br'),answer);el('.answer').append(p)
  const a=document.createElement('article'),s=document.createElement('small')
  s.textContent=author;a.append(s,text);el('.source').append(a)
 }
 proof(false)
}
all('[data-case]').forEach(btn=>btn.onclick=()=>{example(Number(btn.dataset.case))})
all('[data-example]').forEach(button=>button.onclick=()=>{
 example(Number(button.dataset.example))
 if(location.hash==='#examples')navigate()
 else location.hash='examples'
})
el('[data-source]').onclick=()=>{proof(el('.source').hidden)}
el('.hamb').onclick=()=>el('.hamb').setAttribute('aria-expanded',String(el('.navset').classList.toggle('open')))
el('[data-help]').oninput=e=>{
 const docs=all('[data-articles] details')
 docs.forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase()))
 el('[data-nomatch]').hidden=docs.some(d=>!d.hidden)
}

// Section URLs work as native anchors without scripting.
const menu=el('.navset')
const hamburger=el('.hamb')
function closeMenu(){
 menu.classList.remove('open')
 hamburger.setAttribute('aria-expanded','false')
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menu.classList.contains('open')){
  closeMenu()
  hamburger.focus()
 }
})
document.addEventListener('click',event=>{
 if(!hamburger.contains(event.target))closeMenu()
})
function navigate(){
 const id=location.hash.slice(1)
 const target=document.getElementById(id)
 const section=target?.closest('[data-view]')?.dataset.view||'home'
 const selected=section==='home'?(id==='features'?'features':'overview'):section
 all('[data-view]').forEach(node=>node.hidden=node.dataset.view!==section)
 all('nav a').forEach(a=>{
  if(a.hash==='#'+selected)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 closeMenu()
 if(id==='limits'||id==='questions'){
  el('[data-help]').value=''
  el('[data-help]').dispatchEvent(new Event('input'))
  if(id==='limits')target.open=true
 }
 if(!target||id==='overview'||id===section){
  window.scrollTo(0,0)
  if(id)el('main').focus({preventScroll:true})
 }else{
  target.setAttribute('tabindex','-1')
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'start'})
 }
}
window.addEventListener('hashchange',navigate)
all('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
 if(link.hash===location.hash){
  event.preventDefault()
  navigate()
 }
}))
offline('all','codex')
step('calendar')
choose(0)
example(0)
navigate()
})()
