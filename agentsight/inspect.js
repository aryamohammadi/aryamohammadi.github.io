"use strict";
const modal=$('#info');
const prURL='https://github.com/eunomia-bpf/agentsight/pull/149';
const fork='https://github.com/aryamohammadi/agentsight/pull/';
const upstream='https://github.com/eunomia-bpf/agentsight/blob/a13b5a6881bb79ac641c02006bd2b1611a3a4dc2/';
const native=upstream+'agentsight-capture/src/sources/agent_native.rs';
const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>';
const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const codeBlock=t=>'<pre class="wrap">'+escapeText(t)+'</pre>';
const srcLink=(url,label)=>'<a class="sourcelink" target="_blank" rel="noopener noreferrer" href="'+url+'"><i>'+icon('github')+'</i>'+label+'</a>';
function openInfo(group,title,html){
 if(playing)stop(true);
 $('#infotype').textContent=group;$('#info-title').textContent=title;
 $('#info-content').innerHTML=html;
 modal.showModal();modal.scrollTop=0;
}
function showCode(){
 const n=scene,src=source[n];
 const lines=src.code.split('\n').map((line,i)=>{
 const text=escapeText(line).replace(/(&quot;.*?&quot;|"[^"]*")|\b(fn|if|let|for|mut|in|else|continue|return|true|false|match|struct|Some|None|pub|impl|Ok|self|bool|str)\b/g,(m,a)=>a?'<em>'+m+'</em>':'<span>'+m+'</span>');
 return '<b>'+String(i+src.line).padStart(3,' ')+'  </b>'+text;
 }).join('\n');
 openInfo('Merged Rust · PR #149',scenes[n].title,'<p>'+scenes[n].desc+'</p><p><code>'+link(src.link,src.module)+'</code></p><pre tabindex="0">'+lines+'</pre>'+srcLink(src.link,'Open original code')+' &nbsp; &nbsp; '+srcLink(src.test,'See the test')+'<p class="fine">From AgentSight commit a13b5a6 under the '+link('LICENSE-AGENTSIGHT.txt','MIT license')+'.</p>');
}
function contribution(){
 openInfo('Open source · Merged August 10, 2026','Arya Mohammadi’s contribution',
 '<p>AgentSight’s network capture couldn’t read Cursor’s API calls. Arya and Alec Asdourian added support by reading the session files Cursor already saves on disk. Users can now run <code>agentsight top</code> without launching Cursor through a recorder or using <code>sudo</code>.</p>'+
 '<p><strong>Arya built '+link(fork+'8','session discovery')+'.</strong> He identified parent transcripts, made subagent writes refresh the cache and resolved duplicate session IDs across workspaces.</p>'+
 '<p><strong>Arya also built the '+link(fork+'14','read-only SQLite lookup')+'.</strong> It uses Cursor’s composer ID to add the model, session timing and working directory. He covered the behavior with '+link(fork+'20','filesystem tests')+' and '+link(fork+'16','documented the integration')+'.</p>'+
 '<p><strong>Alec implemented '+link(fork+'10','transcript parsing')+' and '+link(fork+'12','the agentvis integration')+'.</strong> The two co-authored the upstream pull request, which Arya opened.</p>'+
 srcLink(prURL,'Read merged PR #149')+'<p class="fine">This interactive diagram illustrates the feature with sample data. The network capture limitations are explained in '+link(upstream+'docs/agents.md#ide-based-agents-cursor-antigravity-windsurf','the project documentation')+'.</p>');
}
function fixtureInfo(){
 openInfo('Sample data','What the demo runs',
 '<p>This is a browser simulation of the Rust logic in PR #149. It uses the prompt, IDs and SQLite query results from the merged tests. It never reads your Cursor files or connects to a live agent.</p>'+
 '<p><strong>Discovery</strong> combines the parent and delegated files. The update scenario advances only the child’s modification time by 120 seconds. The duplicate scenario adds an <code>empty-window</code> copy with the same ID.</p>'+
 '<p><strong>Enrichment</strong> matches the ID to saved data from <code>composerHeaders</code> and <code>cursorDiskKV</code>. The database test spans 200,000 milliseconds. When the database is disconnected, only transcript data remains.</p>'+
 '<p>The output panel summarizes the fields available to <code>agentsight top</code>. The layout is original to this demo.</p>'+
 srcLink(native+'#L1046-L1078','SQLite fixture')+' &nbsp; &nbsp; '+srcLink(native+'#L1176-L1222','Session assertions'));
}
function table(s){
 const rows=s.tokens;
 if(!rows)return '';
 const agg=rows.reduce((t,u)=>({input:t.input+u.input,output:t.output+u.output}),{input:0,output:0});
 const line=(r,i)=>'<tr><td>'+(['Parent','Subagent','Total'][i])+'</td><td>'+r.input+'</td><td>'+r.output+'</td><td>'+(r.input+r.output)+'</td></tr>';
 return '<p><strong>Legacy token counts</strong></p><table><thead><tr><th>Source</th><th>Input</th><th>Output</th><th>Total</th></tr></thead><tbody>'+[...rows,agg].map(line).join('')+'</tbody></table><p class="fine">This test uses older usage records. Newer Cursor sessions may have no local token counts.</p>';
}
function inspect(which){
 if(beforePR&&which===3){contribution();return}
 const {files,session:s,waiting}=active;
 const head=fixture[parentID];
 if(which===0){
   openInfo('Cursor source · JSONL','Parent transcript',
     '<p>AgentSight recognizes the parent because the file name matches its enclosing folder. The name also supplies the composer ID for the database lookup.</p>'+
     codeBlock(files[0].path)+'<p>The test has one user request.</p>'+codeBlock(JSON.stringify(files[0].record,null,2))+
     (scene===2?'<p>Another file has the same ID. The workspace under <code>repo</code> takes priority over this copy.</p>'+codeBlock(files[2].path):'')+
     srcLink(source[scene===2?2:0].link,'View discovery code'));
 }else if(which===1){
   openInfo('Cursor source · JSONL','Subagent transcript',
     '<p>Cursor stores a delegated run in a subfolder of the parent session. Its file contributes to the session’s latest modification time.</p>'+
     codeBlock(files[1].path)+codeBlock('Parent file         +0s\nSubagent file       +'+files[1].time+'s\nSession updated     +'+s.updated+'s\nSessions found       '+active.count)+
     '<p>'+(scene===1?'The child changed after the parent. On the next scan, AgentSight refreshes the parent even though its own transcript is unchanged.':'In the subagent update scenario, only this file changes. Both files still belong to one session.')+'</p>'+
     srcLink(source[1].test,'See the filesystem test'));
 }else if(which===2){
   openInfo('Cursor source · SQLite','state.vscdb',
     '<p>'+(scene===4?'The database is unavailable in this scenario. AgentSight skips this step and returns the session it already parsed.':'AgentSight opens Cursor’s local database in read-only mode. It uses indexed queries to find the session by its composer ID.')+'</p>'+
     (scene===4?'':codeBlock('composerId\n'+parentID+'\n\ncomposerHeaders\n  createdAt       '+head.header[0]+' ms\n  lastUpdatedAt   '+head.header[1]+' ms\n\ncursorDiskKV\n  modelName       '+head.composer.modelConfig.modelName+'\n  fsPath          '+head.composer.workspaceIdentifier.uri.fsPath)+
     '<p>The two timestamps are '+formatDuration(head.header[1]-head.header[0])+' apart. Separate lookups let AgentSight read the model even if the timing record is missing.</p>')+
     srcLink(native+'#L209-L277','View the read-only lookup'));
 }else{
   const summary={session_id:s.id,prompt:s.prompt,subagents:s.children.length,model:s.model||null,duration_ms:s.ms??null,cwd:s.path||null};
   openInfo('AgentSight output','One Cursor session',
      '<p>'+(scene===4?'The database is offline. The prompt and delegated session are still available.':waiting?'The transcript is visible before the SQLite lookup. Model, timing and workspace are still unknown.':'The parent and the delegated run share this session. The model, duration and workspace come from Cursor’s database.')+'</p>'+
      codeBlock(JSON.stringify(summary,null,2))+table(s)+srcLink(source[scene].test,'View the test'));
 }
}
$('#video').addEventListener('click',()=>{
  openInfo('33 seconds · Silent video','Bringing Cursor into AgentSight',
    '<video src="demo.mp4" poster="preview.jpg" controls muted autoplay playsinline preload="metadata" aria-label="The Cursor contribution in 33 seconds"><track kind="captions" srclang="en" label="English" src="captions.vtt"></video><a class="secondary" href="demo.mp4" download="AgentSight-Cursor-Arya-Mohammadi.mp4">Download MP4</a>');
  modal.classList.add('cinema');
});
function openLinkedVideo(){
 if(location.hash==='#watch'&&!modal.open) $('#video').click();
}
window.addEventListener('hashchange',openLinkedVideo);
openLinkedVideo();
modal.addEventListener('close',()=>{
 if(modal.classList.contains('cinema')){
    if(location.hash==='#watch') history.replaceState(null,'',location.pathname+location.search);
    modal.querySelector('video')?.pause();
    $('#info-content').replaceChildren();modal.classList.remove('cinema');
 }
});
$('#viewcode').addEventListener('click',showCode);
$('#testdata').addEventListener('click',fixtureInfo);
['#credits','#about','#core'].forEach(s=>$(s).addEventListener('click',contribution));
$$('[data-inspect]').forEach(el=>el.addEventListener('click',()=>inspect(+el.dataset.inspect)));
$('#close').addEventListener('click',()=>modal.close());
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
document.addEventListener('keydown',e=>{
 if(modal.open||e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();const n=(scene+(e.key==='ArrowRight'?1:-1)+scenes.length)%scenes.length;
   stop();show(n);
   if(controls.includes(e.target))controls[n].focus();
 }else if(e.code==='Space'&&!e.target.closest('button,a,input')){e.preventDefault();playDemo()}
});

