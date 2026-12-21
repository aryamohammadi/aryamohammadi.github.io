// All records are fictional and local. This illustrates the server's decision,
// including an explicit bid lookup, without connecting to a Brickt account.
const simulation = (() => {
  const accounts = new Map([
    ['gc',   { role: 'contractor', company: 'General contractor' }],
    ['apex', { role: 'subcontractor', company: 'Apex Electric' }],
    ['volt', { role: 'subcontractor', company: 'Volt Works' }]
  ]);
  const bids = [
    { id: 'B-104', company: 'Apex Electric', amountUSD: 48600 },
    { id: 'B-105', company: 'Volt Works', amountUSD: 52300 }
  ];

  function mayRead(account, bid) {
    return account.role === 'contractor' ||
      (account.role === 'subcontractor' && account.company === bid.company);
  }

  function request(view, id = null) {
    const account = accounts.get(view);
    const denied = { status: 403, body: { error: 'Access denied' } };
    if (!account) return denied;
    if (id === null) {
      const visible = bids.filter(bid => mayRead(account, bid));
      return { status: 200, body: visible.map(bid => ({ ...bid })) };
    }
    const bid = bids.find(entry => entry.id === id);
    if (!bid || !mayRead(account, bid)) return denied;
    return { status: 200, body: { ...bid } };
  }

  return { request, name: view => accounts.get(view)?.company };
})();
