const push = require('web-push');
const config = require('../public-config.json');
const hosts = new Set(['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com']);

module.exports = async (req,res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const ticket = req.body?.ticket;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(ticket)) return res.status(400).end();
  try {
    push.setVapidDetails('https://makan-mobile-preview.vercel.app',config.publicKey,process.env.VAPID_PRIVATE_KEY);
    // Only a committed DB event can issue this single-use delivery ticket.
    const result = await fetch(config.url+'/rest/v1/rpc/claim_phone_delivery',{
      method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},
      body:JSON.stringify({p_ticket:ticket,p_key:process.env.MAKAN_DELIVERY_KEY}),signal:AbortSignal.timeout(5000)
    });
    if (!result.ok) return res.status(502).end();
    const job = await result.json();
    if (!job) return res.status(404).end();
    const target = new URL(job.subscription.endpoint);
    if (target.protocol!=='https:' || !hosts.has(target.hostname) || target.port || target.username || target.password) return res.status(422).end();
    await push.sendNotification(job.subscription, JSON.stringify({event:job.event,ar:job.ar,id:job.id}),{TTL:3600,timeout:6000});
    return res.status(204).end();
  } catch (e) {
    return res.status([404,410].includes(e.statusCode)?410:502).end();
  }
};
