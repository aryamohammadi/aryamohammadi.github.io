// Independent browser model of the discovery and read-only lookup in PR #149.
// Data is local and synthetic. File times are relative to the parent file.
const parentID = "abc00000-0000-0000-0000-000000000abc";
const childID = "def00000-0000-0000-0000-000000000def";
const root = "~/.cursor/projects/";
const pathFor = workspace => root+workspace+"/agent-transcripts/"+parentID+"/";
const transcript = {"role":"user","message":{"content":[{"type":"text","text":"check the build"}]}};
function filesFor({write=false,duplicate=false}={}){
  const files=[
    {path:pathFor("repo")+parentID+".jsonl",time:0,record:transcript},
    {path:pathFor("repo")+"subagents/"+childID+".jsonl",time:write?120:0,record:{}}
  ];
  if(duplicate) files.push({path:pathFor("empty-window")+parentID+".jsonl",time:1,record:{}});
  return files;
}
function discover(files){
  const candidates = new Map();
  for(const f of files){
    const parts = f.path.split("/");
    if (!f.path.includes("/agent-transcripts/") || !f.path.endsWith(".jsonl")) continue;
    const id = parts.at(-1).slice(0,-6);
    if(id!==parts.at(-2)) continue;
    const workspace = parts[parts.indexOf('agent-transcripts')-1];
    const siblingDir = parts.slice(0,-1).join("/")+"/subagents/";
    const children=files.filter(file=>file.path.startsWith(siblingDir) && /^[^/]+\.jsonl$/.test(file.path.slice(siblingDir.length)));
    const updated=Math.max(f.time,...children.map(child=>child.time));
    const real=workspace!=="empty-window";
    const old=candidates.get(id);
    if(!old || real>old.real || (real===old.real && updated>old.updated))
      candidates.set(id,{id,workspace,real,updated,file:f,children, prompt:f.record.message?.content?.[0]?.text||""});
  }
  return [...candidates.values()];
}
function enrich(session,db){
  if(!db) return {...session};
  const {header,composer}=db[session.id]||{};
  const model=composer?.modelConfig?.modelName;
  const times=header?.[0]!=null&&header?.[1]!=null;
  const ids=[session.id,...session.children.map(c=>c.path.split('/').at(-1).slice(0,-6))];
  const tokens=ids.map(id=>(db[id]?.bubbles||[]).reduce((sum,row)=>({
    input:sum.input+Math.max(0,row.inputTokens||0),
    output:sum.output+Math.max(0,row.outputTokens||0)
  }),{input:0,output:0}));
  return {...session,model:model && model!=='default'?model:undefined,
    ms:times?Math.max(0,header[1]-header[0]):undefined,
    path:composer?.workspaceIdentifier?.uri?.fsPath,tokens};
}
function runCase(scene,waiting=false){
  const files=filesFor({write:scene===1,duplicate:scene===2});
  const candidates=discover(files);
  const session=enrich(candidates[0], scene===4||waiting?null:fixture);
  return {files,session,count:candidates.length,waiting};
}
