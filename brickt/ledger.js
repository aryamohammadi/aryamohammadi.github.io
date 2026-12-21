// Financial records for the local Birch House simulation. A record belongs to
// one relationship. No prices or invoice events go to the shared activity log.
const ledger = (() => {
  const parties = {
    sam: { name:'Sam', line:'Kitchen remodel', base:32000, change:'Add a pantry cabinet', extra:900 },
    eli: { name:'Apex Electric', line:'Electrical rough-in', base:4800, change:'Two extra outlets', extra:350 },
    jo: { name:'Summit Drywall', line:'Hang drywall', base:3200, change:'Patch the pantry wall', extra:240 }
  };
  const keys = Object.keys(parties);
  const overhead = [
    ['Site prep, framing & painting', 8400, 4800],
    ['Materials', 5200, 3100],
    ['Permits & management', 2400, 600]
  ];
  const management = id => id === 'gc' || (id === 'pm' && project.assigned());
  const entitled = (id, key) => keys.includes(key) && (management(id) || id === key);
  const sum = rows => rows.reduce((n, amount) => n + amount, 0);
  const money = n => tour.cash(n);
  const name = id => project.name(id);
  const day = 'Sep 9';
  let records, expenses, followUp;

  function reset() {
    expenses = [];
    followUp = null;
    records = Object.fromEntries(keys.map(key => [key, {
      requests:[], versions:[], decisions:[], invoices:[], payments:[], receipts:[]
    }]));
    records.sam.invoices.push({ number:1, amount:32000, author:'gc', date:'Sep 2' });
    records.sam.payments.push({ number:1, amount:12000, author:'gc', date:'Sep 4' });
  }
  reset();

  function deal(key) {
    const {requests, versions, decisions} = records[key];
    const latest = versions.at(-1);
    const votes = decisions.filter(item => item.version === latest?.version);
    const disputed = votes.find(d => d.dispute);
    const accepted = votes.filter(d => !d.dispute);
    const agreed = !disputed && accepted.some(d => managementSide(d.by)) && accepted.some(d => d.by === key);
    return { latest, accepted, disputed, agreed, requested:requests.length > 0 && !latest };
  }

  // An assignment can end, but a decision Maya made as PM remains recorded.
  const managementSide = id => id === 'gc' || id === 'pm';
  function account(key) {
    const { invoices, payments, receipts } = records[key];
    const change = deal(key);
    const agreed = parties[key].base + (change.agreed ? change.latest.price : 0);
    const issued = sum(invoices.map(i => i.amount));
    const sent = sum(payments.map(i => i.amount));
    const paid = key === 'sam' ? sent : sum(receipts.map(i => i.amount));
    const ready = key === 'sam' || project.confirmed(key);
    const pending = sent - paid;
    const due = issued - sent;
    const draft = ready ? agreed - issued : 0;
    return { agreed, paid, owed:agreed-paid, sent, pending, due, draft, issued, ready };
  }

  function summary(id) {
    if (!management(id)) return entitled(id,id) ? account(id) : null;
    const sam = account('sam'), eli = account('eli'), jo = account('jo');
    const lines = [...overhead.map(row => [...row]),
      [parties.eli.name, eli.agreed, eli.sent], [parties.jo.name, jo.agreed, jo.sent]];
    lines[1][2] += sum(expenses.map(item => item.amount));
    const budget = sum(lines.map(row => row[1]));
    const costs = sum(lines.map(row => row[2]));
    return { sam, eli, jo, lines, budget, costs, forecast:sam.agreed-budget, profit:sam.paid-costs };
  }
  function stage() {
    const e = records.eli;
    if (e.payments.length > e.receipts.length) return 'sent';
    if (e.invoices.length > e.payments.length) return 'issued';
    return e.receipts.length ? 'received' : 'unissued';
  }

  function record(id, key, action, price) {
    if (!entitled(id,key)) return;
    const r = records[key];
    const a = account(key);
    const office = management(id);
    const who = { author:id, date:day };
    const {latest, accepted, disputed, agreed, requested} = deal(key);
    if (action === 'expense' && office && Number.isSafeInteger(price) && price > 0 && price <= 99999) {
      expenses.push({...who, amount:price});
      return 'Materials recorded in the job books';
    }
    if (action === 'issue' && a.draft && (key === 'sam' ? office : id === key)) {
      r.invoices.push({...who, amount:a.draft, number:r.invoices.length + 1});
      return 'Invoice issued';
    }
    if (action === 'pay' && office && a.due && !a.pending) {
      const number = r.invoices.at(-1).number;
      r.payments.push({...who, amount:a.due, number});
      return key === 'sam' ? 'Client payment recorded' : 'Payment recorded. Awaiting receipt.';
    }
    if (action === 'confirm' && !office && key !== 'sam' && a.pending) {
      r.receipts.push({...who, amount:a.pending, number:r.payments.at(-1).number});
      return 'Receipt confirmed';
    }
    if (agreed) return;
    if (action === 'ask' && office && key !== 'sam' && !requested && !latest) {
      r.requests.push(who);
      return 'Quote requested';
    }
    if (action === 'offer' && (office || key !== 'sam' || latest) && (!requested || !office) &&
        Number.isSafeInteger(price) && price >= 0 && price <= 99999) {
      r.versions.push({...who, price, version:r.versions.length + 1});
      return 'New proposal recorded';
    }
    if (!latest || disputed || accepted.some(d => managementSide(d.by) === office)) return;
    if (action === 'dispute' && managementSide(latest.author) !== office) {
      r.decisions.push({by:id, date:day, version:latest.version, dispute:'Already included in scope'});
      return 'Disputed. Agreed price unchanged.';
    }
    if (action === 'accept') {
      r.decisions.push({by:id, date:day, version:latest.version});
      return deal(key).agreed ? 'Change agreed' : 'Approval saved. Waiting for the other party.';
    }
  }

  const button = (label, action, kind='subtle', key='') =>
    '<button class="' + kind + '" data-act="' + action + '" data-party="' + key + '">' + label + '</button>';
  const line = (text, value, note='') => '<div class="ledger-line"><div>' + text +
    (note ? '<div class="muted">' + note + '</div>' : '') + '</div><b>' + value + '</b></div>';
  const stats = items => '<div class="ledger-stats">' + items.map(([title,value]) =>
    '<div><span>' + title + '</span><strong>' + money(value) + '</strong></div>').join('') + '</div>';
  const bar = (label, other='') => '<div class="bar"><h2>' + label + '</h2>' + other + '</div>';
  const badge = (label, positive=false) => '<span class="status ' + (positive?'good':'wait') + '">' + label + '</span>';
  const stamp = record => name(record.author) + ' · ' + record.date;

  function billing(id, key) {
    const a = account(key), r = records[key], client = key === 'sam', office = management(id);
    const number = r.invoices.at(-1)?.number;
    const invoice = number ? 'Invoice 2026-' + String(number).padStart(3,'0') : '';
    const extra = a.draft && (a.pending || a.due) ? '<p>Next invoice draft · ' + money(a.draft) + '</p>' : '';
    const notice = (title, text, cta='') =>
      '<div class="notice ledger-note"><strong>' + title + '</strong><p>' + text + '</p>' + extra + cta + '</div>';
    if (a.pending) {
      return notice(money(a.pending) + ' sent · Awaiting receipt',
        'Bank transfer · ' + stamp(r.payments.at(-1)), office ? '' : button('Confirm receipt','confirm','primary',key));
    }
    if (a.due) {
      return notice(invoice + ' · ' + money(a.due) + ' due',
        office ? (client ? 'Client payment' : parties[key].name) + ' · Bank transfer outside Brickt' :
          'Issued by ' + stamp(r.invoices.at(-1)),
        office ? button(client ? 'Record payment received' : 'Record payment sent','pay','primary',key) : '');
    }
    if (a.draft) {
      return notice('Invoice draft · ' + money(a.draft), parties[key].line +
        (a.agreed > parties[key].base ? ' · Includes agreed change' : ' · Confirmed'),
        (client ? office : !office) ? button('Issue invoice','issue','primary',key) : '');
    }
    if (!a.ready) return notice('Waiting for confirmation',parties[key].line + ' must be confirmed before invoicing.');
    return notice(client ? 'Paid in full' : 'Receipt confirmed',
      money(a.paid) + ' received · ' + stamp((client ? r.payments : r.receipts).at(-1)));
  }

  function books(id) {
    const book = summary(id);
    const next = ['eli','jo'].find(key => book[key].due && !book[key].pending);
    return bar('Job books',button('Cost plan','cost')) +
      stats([['Client paid',book.sam.paid],['Costs paid',book.costs],['Profit to date',book.profit]]) +
      '<div class="ledger-list">' + keys.map(key => {
        const a = book[key], change = deal(key);
        const status = change.disputed ? 'Change disputed' : change.latest && !change.agreed ? 'Review change' :
          change.requested ? 'Quote requested' : a.pending ? 'Awaiting receipt' :
          a.due ? money(a.due) + ' due' : a.draft ? 'Invoice draft' :
          a.paid === a.agreed ? 'Paid' : 'Agreed';
        const label = '<span>' + (key === 'sam' ? 'Sam · Client' : parties[key].name) +
          '<span class="muted">' + status + '</span></span><b>' + money(a.agreed) + '</b>';
        return button(label,'account','ledger-link',key);
      }).join('') + '</div>' + (next ? billing(id,next) : button('Export books (CSV)','export'));
  }

  function costPlan(id) {
    const b = summary(id);
    return bar('Cost plan',button('Back to books','home')) +
      '<table><thead><tr><th>Item</th><th>Planned</th><th>Actual</th></tr></thead><tbody>' +
      [['Client',b.sam.agreed,b.sam.paid], ...b.lines, ['Costs',b.budget,b.costs], ['Profit',b.forecast,b.profit]]
        .map(([label,budget,actual]) => '<tr><th>' + label + '</th><td>' + money(budget) +
          '</td><td>' + money(actual) + '</td></tr>').join('') +
      '</tbody></table>' +
      (expenses.length ? '<div class="ledger-list">' + expenses.map(item =>
        line('Materials',money(item.amount),stamp(item))).join('') + '</div>' : '') +
      '<div class="ledger-tools">' + button('Add cost','add-cost') + button('Export books (CSV)','export','primary') + '</div>';
  }

  function download(id) {
    if (!management(id)) return;
    const b = summary(id);
    const rows = [
      ['Birch House','Planned USD','Actual USD'], ['Client',b.sam.agreed,b.sam.paid],
      ...b.lines,['Costs',b.budget,b.costs],['Profit',b.forecast,b.profit],[],
      ['Party','Record','Invoice','Amount USD','Recorded by','Date','Method']
    ];
    for (const item of expenses) rows.push(['Materials','Cost','',item.amount,name(item.author),item.date,'Bank transfer']);
    for (const key of keys) {
      const r = records[key];
      for (const [label,items] of [['Invoice',r.invoices],[key === 'sam' ? 'Received' : 'Sent',r.payments],['Confirmed',r.receipts]]) {
        for (const item of items) rows.push([parties[key].name,label,item.number,item.amount,name(item.author),
          item.date,label === 'Invoice' ? '' : 'Bank transfer']);
      }
    }
    const body = rows.map(row => row.map(cell => '"' + String(cell).replaceAll('"','""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([body],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Birch-House-books.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),2000);
  }

  function accountView(id, key) {
    const a = account(key);
    const client = key === 'sam';
    const meta = parties[key];
    const { latest, requested, agreed } = deal(key);
    const changeLabel = agreed ? 'Agreed change' : latest ? 'Review change' :
      requested ? 'Quote request' : id === 'sam' ? '' : 'Propose change';
    return bar(management(id) ? meta.name : client ? 'Your payments' : meta.line,
      management(id) ? button('Job books','home') : badge('Agreed',true)) +
      stats([['Agreed',a.agreed],[client ? 'Paid' : 'Received',a.paid],[client ? 'Owed' : 'Balance',a.owed]]) +
      billing(id,key) +
      '<div class="ledger-tools">' + button('Agreement & history','history','subtle',key) +
      (changeLabel ? button(changeLabel,'change','subtle',key) : '') + '</div>';
  }

  const back = key => button('Back','account','subtle',key);
  function history(key) {
    const p = parties[key], r = records[key];
    const client = key === 'sam';
    let body = line(p.line,money(p.base),'Agreed · Jules and ' + name(key) + ' · Sep 2');
    if (r.requests.length) body += line('Quote requested',p.change,stamp(r.requests[0]));
    for (const v of r.versions) {
      const votes = r.decisions.filter(d => d.version === v.version);
      body += line(p.change + ' · v' + v.version,money(v.price),stamp(v));
      for (const vote of votes) body += line(name(vote.by) + (vote.dispute ? ' disputed v' : ' accepted v') +
        v.version,vote.date,vote.dispute);
    }
    for (const invoice of r.invoices) {
      body += line('Invoice 2026-' + String(invoice.number).padStart(3,'0'),money(invoice.amount),stamp(invoice));
      for (const item of r.payments.filter(p => p.number === invoice.number)) {
        body += line(client ? 'Received' : 'Sent',money(item.amount),stamp(item) + ' · Bank transfer');
      }
      for (const item of r.receipts.filter(p => p.number === invoice.number)) {
        body += line('Receipt confirmed',money(item.amount),stamp(item));
      }
    }
    return bar('History',back(key)) + '<div class="ledger-list">' + body + '</div>';
  }

  function changeView(id,key,editing) {
    const office = management(id);
    const p = parties[key];
    const {agreed, requested, disputed, latest, accepted} = deal(key);
    const other = office ? key : 'gc';
    const signed = accepted.some(d => managementSide(d.by) === office);
    const heading = bar(p.change,back(key));
    const otherName = name(other);
    const summary = line(p.line, money(p.base), 'Original amount · Agreed');
    const handoff = button('Continue as ' + otherName,'switch','minor',other);
    if (requested && office) return heading + summary + '<p>Waiting for ' + name(key) + ' to quote.</p>' + handoff;
    if (latest && !editing) {
      const status = disputed ? name(disputed.by) + ' disputed · Already included in scope' : agreed ? 'Agreed by both parties' :
        accepted.length ? 'Accepted by ' + name(accepted[0].by) : 'Awaiting both approvals';
      const card = '<div class="notice ledger-note">' +
        line('Change v' + latest.version,'+' + money(latest.price),stamp(latest)) +
        '<p>' + status + ' · No extra days</p></div>';
      const accept = signed ? handoff : button('Accept v' + latest.version,'accept','primary',key);
      const counter = button('Counter-offer','edit',disputed ? 'primary' : 'subtle',key);
      const challenge = !signed && !disputed && managementSide(latest.author) !== office ?
        button('Already included','dispute','subtle',key) : '';
      return heading + summary + card + line('Agreed total',money(account(key).agreed)) +
        (agreed ? button('View history','history','subtle',key) :
          '<div class="ledger-tools">' + challenge + counter + (disputed ? handoff : accept) + '</div>');
    }

    return heading + summary +
      '<label class="ledger-field">Additional price (USD) · No extra days' +
      '<input type="text" inputmode="numeric" maxlength="6" value="' + (latest?.price ?? p.extra) + '" required></label>' +
      '<div class="ledger-tools">' +
      (office && key !== 'sam' && !latest ? button('Request quote','ask','subtle',key) : '') +
      button(latest ? 'Send counter-offer' : requested ? 'Send quote' : 'Propose change','offer','primary',key) +
      '</div>';
  }

  function render(id, mount) {
    const office = management(id);
    const root = document.createElement('div');
    root.className = 'ledger';
    mount.replaceChildren(root);
    if (!summary(id)) return;
    function show(page, key) {
      if (key && !entitled(id,key)) return;
      const detail = page !== 'home' && !(page === 'account' && !office);
      root.toggleAttribute('data-detail', detail);
      if (page === 'cost' && office) root.innerHTML = costPlan(id);
      else if (page === 'add-cost' && office) root.innerHTML = bar('Materials cost',button('Back','cost')) +
        '<label class="ledger-field">Amount paid (USD)<input inputmode="numeric" value="440" maxlength="6" required></label>' +
        '<p>Bank transfer · ' + name(id) + ' · ' + day + '</p>' + button('Record cost','expense','primary','sam');
      else if (page === 'history') root.innerHTML = history(key);
      else if (page === 'change' || page === 'edit') root.innerHTML = changeView(id,key,page === 'edit');
      else if (page === 'account') root.innerHTML = accountView(id,key);
      else root.innerHTML = office ? books(id) : accountView(id,id);
      if (detail) {
        const title = root.querySelector('h2');
        title.tabIndex = -1;
        title.focus({preventScroll:true});
      }
    }
    if (followUp?.id === id) show(followUp.page,followUp.key);
    else show('home');
    root.addEventListener('click', event => {
      const target = event.target.closest('button[data-act]');
      if (!target || !root.contains(target) || !root.isConnected || !summary(id)) return;
      const {act,party} = target.dataset;
      if (act === 'export') return download(id);
      if (act === 'switch') {
        const key = office ? party : id;
        if (!entitled(party,key)) return;
        followUp = {id:party,page:'change',key};
        tour.open(party,'money');
        followUp = null;
        return;
      }
      if (['add-cost','cost','home','account','history','change','edit'].includes(act)) return show(act,party);
      let price;
      if (act === 'offer' || act === 'expense') {
        const input = root.querySelector('input');
        const value = input.value.trim();
        if (!/^([0-9]{1,5}|[0-9]{1,2},[0-9]{3})$/.test(value)) {
          input.setCustomValidity(value ? 'Enter whole dollars from $0 to $99,999.' : 'Enter an amount.');
          input.reportValidity();
          return;
        }
        price = Number(value.replace(',',''));
        if (act === 'expense' && price === 0) {
          input.setCustomValidity('Enter a cost above zero.');
          input.reportValidity();
          return;
        }
      }
      const result = record(id,party,act,price);
      if (!result) return;
      if (['offer','ask','dispute','accept'].includes(act)) followUp = {id,page:'change',key:party};
      if (act === 'expense') followUp = {id,page:'cost'};
      tour.draw();
      followUp = null;
      tour.message(result);
    });
    root.addEventListener('input', event => event.target.setCustomValidity(''));
  }

  return {render, reset, summary, stage};
})();
