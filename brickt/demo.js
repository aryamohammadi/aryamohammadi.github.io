'use strict';

const tour = (() => {
  const el = selector => document.querySelector(selector);
  const mount = el('#workspace');
  const guide = el('#guide');
  const modal = el('#form-panel');
  const number = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0});
  const cash = amount => number.format(amount);
  const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
  const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const step = (label, fn, style = 'primary', symbol = '') => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = style;
    btn.textContent = label;
    if (symbol) btn.insertAdjacentHTML('beforeend',icon(symbol));
    btn.onclick = fn;
    return btn;
  };
  const text = (label,style='') => '<span class="' + style + '">' + label + '</span>';
  const status = (label,style='') => text(label,'status ' + style);
  const f = (id,label,placeholder='') => '<label for="' + id + '">' + label +
    '</label><textarea id="' + id + '" placeholder="' + placeholder + '" maxlength="320" rows="3" required></textarea>';
  const visitDate = visit => new Date(visit.day + 'T' + visit.hour).toLocaleString('en-US',{
    weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'
  });
  const nextName = () => project.assigned() ? 'pm' : 'gc';
  const roster = ['jo','eli','pm','gc','sam'];
  let user = 'jo';
  let tab = 'today';
  let messageTimer;

  function message(label) {
    el('#announcement').textContent = label;
    let note = el('#snack');
    if (!note) {
      note = document.createElement('div');
      note.id = 'snack';
      note.setAttribute('aria-hidden','true');
      document.body.append(note);
    }
    clearTimeout(messageTimer);
    note.textContent = label;
    note.hidden = false;
    messageTimer = setTimeout(() => {note.hidden = true;},3000);
  }
  function open(person,section = 'today') {
    if (!project.people().includes(person)) return;
    if (modal.open) modal.close();
    user = person;
    tab = section;
    if (el('#snack')) el('#snack').hidden = true;
    draw();
    if (el('.console').getBoundingClientRect().top < -8) el('.console').scrollIntoView({block:'start'});
  }
  function append(html) { mount.insertAdjacentHTML('beforeend',html); }
  function actions(...buttons) {
    const row = document.createElement('div');
    row.className = 'actions';
    row.append(...buttons);
    mount.append(row);
  }
  function handoff(person,section,label,caption) {
    const secondary = mount.querySelector('button.primary, .ledger .primary');
    guide.innerHTML = '<span class="mono">' + caption + '</span>';
    guide.append(step(label,() => open(person,section),secondary ? 'subtle' : 'primary','arrow'));
    guide.hidden = false;
  }

  function form(title, body, button, save) {
    modal.innerHTML = '<div class="bar dialog-head"><h2 id="form-title">' + title +
      '</h2><button class="icon" type="button" aria-label="Close">' + icon('close') +
      '</button></div><form class="copy stack">' + body +
      '<p class="error" role="alert"></p><button class="primary">' + button + '</button></form>';
    modal.querySelector('.icon').onclick = () => modal.close();
    modal.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const inputs = Array.from(modal.querySelectorAll('input,textarea,select'));
      const values = inputs.map(input => input.value.trim());
      if (inputs.some((input,i) => input.required && !values[i]) || !save(...values)) {
        modal.querySelector('.error').textContent = 'Check the details and try again.';
        return;
      }
      modal.close();
      draw();
    };
    modal.setAttribute("aria-labelledby", "form-title");
    modal.showModal();
  }
  modal.addEventListener('close',() => {modal.replaceChildren(); modal.removeAttribute("aria-labelledby");});

  function assignment() {
    const pm = project.assigned();
    form('Job team', '<div>' + project.people().map(id => {
      const p = project.crew[id];
      return '<div class="row"><strong>' + p.name + '</strong><span>' + p.title + '</span></div>';
    }).join('') + '</div><p class="muted">' +
      (pm ? 'Removing Maya ends her access to this job. Her previous actions stay in the history.'
        : 'Maya will have access to the work plan, schedule and books for this job.') +
      '</p>',pm ? 'Remove Maya' : 'Assign Maya',() => project.assign(user));
  }

  function setup(plan) {
    const field = (label,choice) => '<label>' + label + '<select>' + ['On file','To be added']
      .map(option => '<option' + (choice === option ? ' selected' : '') + '>' + option + '</option>')
      .join('') + '</select></label>';
    const extra = plan.tasks.some(t => t.inspection || (t.owner === 'eli' && t.done)) ? '' :
      '<label>Framing inspection · Wed, Sep 9<select><option value="">None scheduled</option>' +
      '<option>9:30 AM</option><option>11:00 AM</option><option>1:00 PM</option></select></label>' +
      '<p class="muted">If scheduled, the inspection must pass before electrical work can start.</p>';
    form('Job details', '<b>Birch House · Kitchen remodel</b>' + field('Plans',plan.plans) +
      field('Permit',plan.permit) + extra,'Save details',(...values) => project.setup(user,...values));
  }

  function jobPlan(plan) {
    const client = user === 'sam';
    const rows = plan.tasks.map(task => {
      const state = task.blocked ? 'Waiting on ' + task.blocked.toLowerCase() :
        task.done ? (task.confirmed ? (task.inspection ? 'Passed' : 'Confirmed') : 'Done · Awaiting confirmation') : task.state;
      const company = client ? task.trade : project.crew[task.owner].company;
      return '<li class="task"><span class="tick ' + (task.done ? 'done' : task.blocked ? '' : 'ready') + '">' +
        (task.done ? icon('check') : '') + '</span><div><strong>' + task.label + '</strong><small>' +
        company + '</small></div>' + text(state,task.confirmed ? 'state green' :
          task.done || task.blocked || task.reason ? 'state amber' : 'state green') + '</li>';
    });
    append('<div class="panel-title"><h2>Work plan</h2></div><ol class="task-list">' + rows.join('') + '</ol>');
    if (project.manages(user)) el('.panel-title').append(step('Job details',()=>setup(plan),'subtle'));
    append('<div class="paperwork"><span class="muted">Plans · ' + plan.plans + ' &nbsp; / &nbsp; Permit · ' + plan.permit + '</span></div>');
    if (user === 'gc') el('.paperwork').append(step('Manage team',assignment,'subtle'));
    const first = plan.tasks.find(t=>!t.confirmed);
    if (!first) return actions(step('View updates',()=>open(user,'updates'),'primary','arrow'));
    if (first.owner === user || (project.manages(user) && (first.done || first.owner === 'gc'))) {
      actions(step('Open today’s work',()=>open(user),'primary','arrow'));
    } else {
      actions(step('View schedule',()=>open(user,'schedule'),'primary','arrow'));
    }
  }

  function visitCard(plan,compact=false) {
    const visit = project.visit(user);
    const blocked = !plan.tasks.find(t=>t.owner==='eli').done;
    if (!visit) return '<p class="notice">No upcoming visit.</p>';
    const cancelled = !!visit.reason;
    const state = cancelled ? status('Cancelled') : blocked ? status('On hold','wait') : status('Ready','good');
    return '<div class="visit ' + (compact ? 'compact' : '') + '">' +
      '<div class="bar"><div class="stamp">' + icon('calendar') + '<b>' + visitDate(visit) +
      '</b></div>' + state + '</div>' + (compact && user === 'jo' ? '' : '<p>' + (user === 'sam' ? 'Drywall' : 'Summit Drywall · Hang drywall') +
      '</p>') + (cancelled ? '<p>Reason · ' + esc(visit.reason) + '</p>' :
        blocked ? '<p class="amber">Waiting on electrical rough-in</p>' : '') + '</div>';
  }

  function schedule(plan) {
    const visit = project.visit(user);
    const inspection = plan.tasks.find(t=>t.inspection);
    append('<div class="panel-title"><h2>Site visits</h2><span class="muted">Sept 2026</span></div>' +
      (inspection ? '<div class="visit"><div class="bar"><b>Wed, Sep 9, ' + inspection.inspection + '</b>' +
       (inspection.done ? status('Passed','good') : status('Scheduled')) +
       '</div><p>Framing inspection</p></div>' : '') + visitCard(plan));
    const choices = [];
    if (visit && !visit.reason && (project.manages(user) || user === 'jo')) {
      choices.push(step('Cancel visit',() => form('Cancel drywall visit',f('cancel-why','Reason for cancellation'),
        'Cancel visit',reason => project.setVisit(user,null,null,reason)),'subtle'));
    }
    if (user === 'jo') {
      choices.push(step(visit.reason ? 'Schedule a visit' : 'Move visit',() =>
        form('Drywall visit','<label for="day">Site date</label><input type="date" id="day" required min="2026-09-09" max="2026-09-30" value="' + visit.day +
        '"><label for="hour">Time</label><input type="time" id="hour" required value="' + visit.hour + '">',
        'Save visit',(day,hour) => project.setVisit(user,day,hour,''))));
    } else choices.push(step('Work plan',()=>open(user,'plan'),'primary','arrow'));
    actions(...choices);
  }

  function photoMarkup(id) {
    const img = project.posts(user).find(item => item.id === id);
    if (!img) return '';
    return '<button data-photo="' + img.id + '" class="proof"><img alt="Site photo" src="' +
      img.url + '">View proof' + icon('expand') + '</button>';
  }

  function siteUpdates() {
    append('<div class="panel-title"><h2>Job updates</h2><span class="muted">Wed, Sep 9</span></div>');
    if (user === 'sam') {
      const photos = project.posts(user);
      if (photos.length) append('<div class="bar">' + photos.map(pic => photoMarkup(pic.id)).join('') + '</div>');
    }
    const rows = project.updates(user).map(item =>
      '<li class="event"><div><strong>' + item.title + '</strong><small>' + project.name(item.by) +
      ' · ' + item.time + '</small>' + (item.note ? '<p>' + esc(item.note) + '</p>' : '') +
      (item.photo != null ? photoMarkup(item.photo) : '') + '</div></li>');
    append('<ol id="events" tabindex="0" aria-label="Activity">' + rows.join('') + '</ol>');
    const pending = project.requests(user).findIndex(item => !item.closed);
    if (user === 'sam') actions(step('Ask the contractor',() => form('New request',
      f('question','What would you like to change?') +
      '<p class="muted">This message doesn’t change your agreement or price.</p>',
      'Send request',note => project.ask(user,note))));
    else if (pending >= 0) actions(step('Reply to Sam',() => form('Client request',
      '<blockquote>' + esc(project.requests(user)[pending].note) + '</blockquote>' + f('answer','Reply'),
      'Send reply',note => project.answer(user,pending,note))));
    else actions(step('View plan',() => open(user,'plan'),'primary','arrow'));
  }

  function bindProof() {
    mount.querySelectorAll('[data-photo]').forEach(btn => {
      btn.onclick = () => {
        const pic = project.posts(user).find(p => p.id === Number(btn.dataset.photo));
        if (!pic) return;
        const canPost = project.manages(user);
        form('Site photo','<img class="picture" alt="Site proof" src="' + pic.url + '">' +
          (canPost ? '<p class="muted">Only the photo is shared with Sam. Your team’s notes stay private.</p>' : ''),
          canPost ? pic.posted ? 'Remove from client view' : 'Post to client' : 'Close',
          () => !canPost || project.post(user,pic.id));
      };
    });
  }

  function doneForm(index) {
    append('<div class="field"><label for="proof-note">Site note <span class="muted">· Optional</span></label>' +
      '<input id="proof-note" placeholder="Add a note" maxlength="240"></div>' +
      '<div id="attachment"><input type="file" class="visually-hidden" id="proof-file" accept="image/jpeg,image/png,image/webp">' +
      '<label for="proof-file">' + icon('photo') + ' <span>Add photo</span></label></div><p class="error" role="alert"></p>');
    const input = el('#proof-file');
    input.onchange = () => {
      el('#attachment span').textContent = input.files.length ? 'Photo attached · Replace' : 'Add photo';
      el('#attachment button')?.remove();
      if (input.files.length) el('#attachment').append(step('Remove',() => {input.value='';input.onchange();},'subtle'));
    };
    actions(step('View plan',()=>open(user,'plan'),'subtle'),step('Mark done', () => {
      if (!project.complete(user,index,el('#proof-note').value.trim(),input.files[0])) {
        el('#workspace .error').textContent = 'Choose a JPG, PNG or WebP under 8 MB, or remove the photo.';
        return;
      }
      draw();
    },'primary','check'));
  }

  function client(plan) {
    const summary = ledger.summary('sam');
    const next = plan.tasks.find(task => !task.done);
    append('<div class="panel-title"><h2>My remodel</h2>' + status('Client view') + '</div>' +
      '<p class="lead">' + (next ? 'Up next · ' + next.label : 'All work done') + '</p>' +
      visitCard(plan,true) + '<div class="totals">' +
      [['Agreed price',summary.agreed],['Paid',summary.paid],['Owed',summary.owed]].map(([key,amount]) =>
        '<div class="row"><span>' + key + '</span><b>' + cash(amount) + '</b></div>').join('') + '</div>');
    actions(step('Job updates',()=>open('sam','updates'),'subtle'),step('View my invoice',()=>open('sam','money'),'primary','arrow'));
  }

  function today(plan) {
    if (user === 'sam') return client(plan);
    const manager = project.manages(user);
    const visit = project.visit(user);
    const pending = plan.tasks.findIndex(t => t.done && !t.confirmed && !t.blocked);
    const i = manager ? (pending >= 0 ? pending : plan.tasks.findIndex(t=>!t.done)) :
      plan.tasks.findIndex(t=>t.owner===user);
    const task = plan.tasks[i];
    if (!task) {
      append('<h2>All work confirmed</h2><p class="muted">Birch House · ' + plan.tasks.length + ' tasks</p>');
      actions(step('Open the books',()=>open(user,'money'),'primary','arrow'));
      return;
    }
    const company = project.crew[task.owner].company;
    const mine = task.owner === user || (manager && task.owner === 'gc');
    const kicker = manager ? task.done ? 'Awaiting your review' : 'On site today' : 'Your work';
    const label = task.blocked ? status('Waiting','wait') : task.confirmed ? status('Confirmed','good') :
      task.done ? status('Done · Awaiting confirmation','wait') : task.reason ? status('Sent back','wait') : status('Ready','good');
    append('<div class="panel-title"><span class="mono">' + kicker + '</span>' + label + '</div>' +
      '<h2 class="headline">' + task.label + '</h2><p class="muted subline">' + company + '</p>');
    if (task.reason) append('<p class="notice amber">Sent back · ' + esc(task.reason) + '</p>');
    if (task.done && task.note) append('<blockquote>' + esc(task.note) + '</blockquote>');
    if (task.done && task.photo != null) append(photoMarkup(task.photo));
    if (task.inspection) {
      append('<p class="notice">Wed, Sep 9 · ' + task.inspection + ' · Electrical rough-in is waiting.</p>');
      actions(step('Record pass',()=>{project.complete(user,i);draw();},'primary','check'));
      return;
    }
    if (task.owner === 'eli' && task.blocked) {
      append('<p class="notice wait">Waiting on ' + task.blocked.toLowerCase() + '.</p>');
      return handoff(nextName(),'today','Continue as ' + project.name(nextName()),'Inspection');
    }
    if (task.owner === 'jo' && task.blocked) {
      append(visitCard(plan,true) + '<div class="chain"><div>' + icon('volt') +
        '<span>Electrical rough-in<small>Apex Electric</small></span></div><div>' +
        icon('lock') + '<span>Hang drywall<small>Summit Drywall</small></span></div></div>');
      return handoff('eli','today','Continue as Eli','Apex Electric');
    }
    if (task.owner === 'eli') {
      if (task.done && !visit.reason) append('<div class="notice good">' + icon('check') +
        '<div><b>Drywall is ready</b><p>Summit Drywall · ' + visitDate(visit) + '</p></div></div>');
      if (!task.done && !visit.reason) append('<div class="notice">' + icon('clock') +
        '<div><b>Drywall is waiting</b><p>Summit Drywall · ' + visitDate(visit) + '</p></div></div>');
    }
    if (task.done && !task.confirmed) {
      if (manager) {
        actions(step('Send back',() => form('Send work back',f('reason','What needs attention?') +
          '<p class="muted">The next trade will have to wait again.</p>','Send back',reason =>
            project.review(user,i,reason)),'minor'),step('Confirm',() => {project.review(user,i);draw();},'primary','check'));
      } else {
        const id = nextName();
        handoff(id,'today','Review as ' + project.name(id),'Contractor review');
      }
    } else if (task.confirmed) {
      actions(step('View my invoice',()=>open(user,'money'),'primary','arrow'));
    } else if (manager && task.owner === 'jo' && ledger.stage() === 'unissued') {
      append('<div class="notice good">' + icon('check') + '<div><b>Electrical rough-in confirmed</b>' +
        '<p>Apex Electric can now issue its invoice.</p></div></div>');
      handoff('eli','money','Open Eli’s draft','Apex Electric');
    } else if (mine) doneForm(i);
    else {
      if (task.owner === 'jo') append(visitCard(plan,true));
      handoff(task.owner,'today','Continue as ' + project.name(task.owner),company);
    }
  }

  function money() {
    ledger.render(user,mount);
    const stage = ledger.stage();
    if (user === 'eli' && stage === 'issued') handoff('gc','money','Continue as Jules','General contractor');
    else if (project.manages(user) && stage === 'sent') handoff('eli','money','Confirm as Eli','Apex Electric');
    else if (user === 'eli' && stage === 'received') handoff('sam','today','Open Sam’s portal','Client view');
    else if (user === 'eli' && !project.confirmed('eli')) handoff('eli','today','Your work','Birch House');
    else if (user === 'jo' && !project.confirmed('jo')) handoff('jo','today','Your work','Birch House');
  }

  function draw() {
    if (!project.people().includes(user)) user='gc';
    const account = project.crew[user];
    const plan = project.plan(user);
    el('#actor').textContent = account.name + ' · ' + account.title;
    el('#initial').textContent = account.name[0];
    el('#company').textContent = account.company;
    el('#person').replaceChildren(...roster.filter(id=>project.people().includes(id)).map(id => {
      const p = project.crew[id];
      return new Option(p.name + ' · ' + (id==='jo'||id==='eli'?p.company:p.title),id,false,user===id);
    }));
    el('#percent').textContent = plan.percent + '%';
    el('#count').textContent = plan.count + ' of ' + plan.tasks.length + ' tasks finished';
    el('.track').innerHTML = plan.tasks.map(t=>'<span class="' + (t.done ? 'filled' : '') + '"></span>').join('');
    document.querySelectorAll('[data-panel]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.panel===tab));
    mount.replaceChildren();
    mount.className = 'view-' + tab;
    guide.hidden = true;
    guide.replaceChildren();
    ({today,plan:jobPlan,schedule,updates:siteUpdates,money})[tab](plan);
    bindProof();
    el('#announcement').textContent = account.name + ', ' + tab + '. ' + plan.count + ' of ' + plan.tasks.length + ' tasks done. ' +
      (mount.querySelector('h2')?.textContent || '');
  }
  function start() {
    el('#person').onchange = event => open(event.target.value,tab);
    document.querySelectorAll('[data-panel]').forEach(btn => btn.onclick = () => open(user,btn.dataset.panel));
    el('#reset-view').onclick = () => {
      project.reset();
      ledger.reset();
      open('jo');
      message('Birch House reset');
    };
    draw();
  }
  return {open,draw,message,icon,cash,start};
})();
tour.start();

const find = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const film = find('#film');
const video = find('video');
all('[data-dialog]').forEach(button => button.addEventListener('click', () => {
  document.getElementById(button.dataset.dialog).showModal();
}));
all('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
all('dialog').forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const { top, left, bottom, right } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right ||
      event.clientY < top || event.clientY > bottom) dialog.close();
}));

function showVideo() {
  if (location.hash !== '#watch') {
    if (film.open) film.close();
    return;
  }
  if (!film.open) film.showModal();
  video.currentTime = 0;
  video.play().catch(() => { /* Playback can still be started with the native controls. */ });
}
film.addEventListener('close', () => {
  video.pause();
  if (location.hash === '#watch') history.replaceState(null, '', location.pathname + location.search);
});
find('.watch').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.replaceState(null, '', '#watch');
  showVideo();
});
window.addEventListener('hashchange', showVideo);
showVideo();
