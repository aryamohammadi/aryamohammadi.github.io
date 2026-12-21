// Standalone product tour. All participants, records and actions are local examples.
// These filters shape the demo screens. They are not a production authorization layer.
const project = (() => {
  const crew = {
    gc:{name:'Jules', title:'General contractor', company:'Fairmont Builders'},
    pm:{name:'Maya', title:'Project manager', company:'Fairmont Builders'},
    eli:{name:'Eli', title:'Electrician', company:'Apex Electric'},
    jo:{name:'Jo', title:'Drywall installer', company:'Summit Drywall'},
    sam:{name:'Sam', title:'Client', company:'Homeowner'}
  };
  const name = id => crew[id]?.name;
  let work, log, assignedPM, visit, serial, proof, mentions, paperwork;
  const manages = id => id === 'gc' || (id === 'pm' && assignedPM);
  const people = () => Object.keys(crew).filter(id => id !== 'pm' || assignedPM);
  const confirmed = owner => work.some(t => t.owner === owner && t.confirmed);
  function record(by, title, audience = 'all', note = '', photo = null) {
    serial++;
    const minutes = 8 * 60 + serial * 3;
    const time = new Date(2026,8,9,0,minutes).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    log.unshift({id:serial, by, title, audience, note, time, photo});
  }
  function reset() {
    for (const file of proof || []) URL.revokeObjectURL(file.url);
    proof = [];
    mentions = [];
    serial = 0;
    assignedPM = true;
    paperwork = {plans:'On file',permit:'To be added'};
    visit = {day:'2026-09-10', hour:'09:00', reason:''};
    work = [
      {label:'Site prep', trade:'Preparation', owner:'gc',done:true,confirmed:true},
      {label:'Framing', trade:'Carpentry',owner:'gc',done:true,confirmed:true},
      {label:'Electrical rough-in',trade:'Electrical',owner:'eli',done:false,confirmed:false},
      {label:'Hang drywall',trade:'Drywall',owner:'jo',done:false,confirmed:false},
      {label:'Painting',trade:'Finishes',owner:'gc',done:false,confirmed:false}
    ];
    log = [];
    record('gc','Confirmed framing');
    record('jo','Scheduled the drywall visit');
    record('pm','Drywall is waiting on electrical rough-in','jo');
  }
  reset();

  function plan(viewer) {
    const tasks = work.map((task, i) => {
      const blocked = work.slice(0,i).reverse().find(t => !t.done);
      const state = blocked ? 'Waiting' : task.confirmed ? 'Confirmed' :
        task.done ? 'Awaiting confirmation' : task.reason ? 'Sent back' : 'Ready';
      const {note, photo, reason, ...shared} = task;
      const detail = visible(viewer,task.owner) ? {note,photo,reason} : {};
      return {...shared, ...detail, state, blocked:blocked?.label};
    });
    const count = tasks.filter(t=>t.done).length;
    return {tasks, count, percent:Math.round(count / tasks.length * 100), ...paperwork};
  }

  function setup(by, plans, permit, inspectionTime) {
    const valid = v => v === 'On file' || v === 'To be added';
    if (!manages(by) || !valid(plans) || !valid(permit)) return false;
    if (inspectionTime) {
      if (work.some(t => t.inspection || (t.owner === 'eli' && t.done)) ||
          !['9:30 AM','11:00 AM','1:00 PM'].includes(inspectionTime)) return false;
      work.splice(2,0,{label:'Framing inspection',trade:'Inspection',owner:'gc',done:false,
        inspection:inspectionTime,confirmed:false});
      record(by,'Scheduled framing inspection · Wed, ' + inspectionTime);
      record(by,'Electrical rough-in is waiting on the framing inspection','eli');
    }
    if (plans !== paperwork.plans || permit !== paperwork.permit) record(by,'Updated plans and permit status');
    paperwork = {plans,permit};
    return true;
  }

  function notice(owner, by) {
    if (owner !== 'eli' || visit.reason) return;
    record(by,work.find(t=>t.owner==='eli').done ? 'Drywall visit ready' : 'Drywall visit on hold · Electrical rough-in reopened','jo');
  }

  function complete(by, i, note = '', file = null) {
    const task = work[i];
    if (!task || task.done || plan().tasks[i].blocked || !people().includes(by)) return false;
    if (task.owner === 'gc' ? !manages(by) : task.owner !== by) return false;
    if (file && (!/^image\/(jpeg|webp|png)$/.test(file.type) || file.size > 8000000)) return false;
    const photo = file ? {id:proof.length,url:URL.createObjectURL(file),owner:by,posted:false} : null;
    if (photo) proof.push(photo);
    task.done = true;
    task.reason = '';
    task.note = note;
    task.photo = photo?.id;
    task.confirmed = task.owner === 'gc';
    record(by,task.label + (task.inspection ? ' passed' : task.confirmed ? ' confirmed' : ' marked done'));
    if (task.inspection) record(by,'Electrical rough-in ready','eli');
    if (note || photo) record(by,task.label + ' · Site update',by,note,photo?.id);
    notice(by,by);
    return true;
  }

  function review(by, i, reason = '') {
    const task = work[i];
    if (!manages(by) || !task?.done || task.confirmed || plan().tasks[i].blocked || (reason && !reason.trim())) return false;
    if (reason) {
      task.done = false;
      task.reason = reason.trim();
      record(by,task.label + ' sent back',task.owner,task.reason);
      notice(task.owner,by);
    } else {
      task.confirmed = true;
      record(by,task.label + ' confirmed');
    }
    return true;
  }

  function setVisit(by,day,hour,reason) {
    if (reason?.trim()) {
      if ((!manages(by) && by !== 'jo') || visit.reason) return false;
      visit.reason = reason.trim();
      record(by,'Cancelled drywall visit','jo',visit.reason);
    } else {
      if (by !== 'jo' || !/^2026-09-\d\d$/.test(day) || day < '2026-09-09' || day > '2026-09-30' ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(hour)) return false;
      visit = {day,hour,reason:''};
      record(by,'Rescheduled drywall visit');
      if (!work.find(t=>t.owner==='eli').done) record(by,'Visit on hold · Electrical rough-in must finish first','jo');
    }
    return true;
  }

  function assign(by) {
    if (by !== 'gc') return false;
    assignedPM = !assignedPM;
    record(by, assignedPM ? 'Assigned Maya to Birch House' : 'Removed Maya from Birch House','gc');
    return true;
  }
  function visible(by, scope) {
    return people().includes(by) && (scope === 'all' || manages(by) || scope === by);
  }
  function posts(by) {
    return proof.filter(p => visible(by,p.owner) || (by === 'sam' && p.posted)).map(p => ({...p}));
  }
  function post(by,id) {
    const photo = proof[id];
    if (!manages(by) || !photo) return false;
    photo.posted = !photo.posted;
    record(by,photo.posted ? 'Shared a photo with the client' : 'Withdrew a client photo');
    return true;
  }
  function ask(by,note) {
    if (by !== 'sam' || !note.trim()) return false;
    mentions.push({note:note.trim(), closed:false});
    record(by,'Raised a request','sam',note.trim());
    return true;
  }
  function answer(by,i,note) {
    if (!manages(by) || !mentions[i] || mentions[i].closed || !note.trim()) return false;
    mentions[i].closed = true;
    record(by,'Answered Sam','sam',note.trim());
    return true;
  }
  return {name, people, crew, plan, setup, confirmed, manages, complete, review, setVisit, assign, reset, posts, post, ask, answer,
    assigned:()=>assignedPM,
    visit:by => by === 'sam' ? (visit.reason ? null : {day:visit.day,hour:visit.hour}) : {...visit},
    requests:by => manages(by) ? mentions.map(item=>({...item})) : [],
    updates:by => log.filter(e=>visible(by,e.audience)).map(e=>({...e}))};
})();
