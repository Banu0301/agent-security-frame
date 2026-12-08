var PL=["Identity and input","Decision","Execution","Assurance"];
var PD=["Who is asking, and what the model is allowed to read.","Where every request is checked before anything happens.","What touches real systems, and how to undo or stop it.","Proof, detection and continuous improvement."];
var TIER=["","Day 1","Before real users","Guardrails","Mature teams"];
var L=[
[0,"Identity and session binding","Every tool call carries a verified user and tenant, so “who” in policy is real.","OIDC or OAuth, short-lived JWT, tenant id set by the server and never read from the prompt.","Login friction and token plumbing across services.",1,1],
[0,"Input guardrails","Screens prompts before the model sees them: injection, jailbreak, PII.","Llama Guard, NeMo Guardrails or Lakera. Presidio to redact PII.","Adds latency and false positives. It is probabilistic, so never the only control.",3,0],
[0,"Untrusted content handling","Retrieved documents, emails and web pages are data, never instructions.","Label and delimit retrieved text, strip tool-like syntax, never auto-act on retrieved content.","Can remove useful context and adds processing.",3,1],
[1,"Instruction hierarchy","System prompt outranks user, which outranks tool data.","Separate message roles, wrap tool output as quoted data, test with injection suites.","The model can still be fooled, so treat it as defence in depth.",1,0],
[1,"Tool gateway","One choke point. The model has no direct access to any tool.","A FastAPI service in front of every tool, one call contract, deny by default.","One more hop and a single point of failure to harden.",1,0],
[1,"Argument and ownership checks","Checks shape and meaning of each call: amount range, order belongs to this user.","Pydantic schemas plus database ownership lookups before execution.","Rigid. Needs updating whenever a tool changes.",1,1],
[1,"Policy engine","Allow or deny based on who, action, resource and context.","Start with role checks and limits in code. Move to Cedar or OPA when rules get complex.","Code is quick to ship but harder to audit. Engines add ops cost.",1,0],
[1,"Risk tiers and human approval","Low risk runs, medium is capped, high needs a person.","LangGraph interrupt. Approver sees exact arguments, has an identity and a timeout.","Adds latency. Too many approvals cause fatigue.",2,0],
[2,"Scoped credentials","One tool, one scope, a few minutes of life.","Vault or AWS STS, per-call tokens, no long-lived keys inside the agent.","Token minting latency and more infrastructure.",1,0],
[2,"Idempotency and rollback","Retries and loops never refund or send twice.","Idempotency key per action in Redis or the database. Compensating actions for undo.","Extra state. Some actions cannot be undone.",2,1],
[2,"Limits, budgets and kill switch","Caps on calls, spend and refunds. One flag turns off write tools.","Per-user and per-day counters, feature flag, circuit breaker.","Can block legitimate bursts. Limits need tuning.",2,1],
[2,"Fail closed","If policy, guardrail or auth is down, the answer is deny.","Explicit timeouts and default-deny paths, tested with failure drills.","Safer, but availability drops.",2,1],
[2,"Sandbox and egress control","Tools run isolated and reach only approved hosts.","Containers or gVisor, network policies, DNS allow-list.","More infrastructure. Matters most for code-running or browsing agents.",4,1],
[3,"Output guardrails","Checks answers before the user sees them: leaks, format, policy.","Schema validation, secret and PII scanners, refusal checks.","Latency, and false positives frustrate users.",3,0],
[3,"Audit log","Append-only record of every decision: who, what, why, result.","Postgres with a hash chain, or S3 Object Lock. Redact PII and set retention.","Forensics versus privacy. Log metadata freely, sensitive content sparingly.",1,0],
[3,"Observability and alerts","Spots abuse and drift in production.","Langfuse, LangSmith or OpenTelemetry. Alert on refund spikes and denial spikes.","Cost and alert noise.",4,1],
[3,"Red team, evals and versioning","Findings become tests and policies. Changes ship safely.","promptfoo, garak or PyRIT in CI. Version prompts and policies. Canary rollouts.","Slower iteration. Needs a clear owner.",4,0],
[3,"Third-party tool vetting","MCP servers and plugins are part of your supply chain.","Pin versions, review scopes, allow-list servers, treat their output as untrusted.","Slower adoption of new tools.",4,1]
];
var K="agent-sec-decisions",D={},F="all";
try{D=JSON.parse(localStorage.getItem(K)||"{}")}catch(e){D={}}
function save(){try{localStorage.setItem(K,JSON.stringify(D))}catch(e){}}
function show(i){var l=L[i];if(F==="p1")return l[5]===1;if(F==="new")return l[6]===1;if(F==="open")return !D[i];return true}
function card(i){var l=L[i],d=D[i]||"";
var b=["need","later","skip"].map(function(v){return '<button data-i="'+i+'" data-v="'+v+'" aria-pressed="'+(d===v)+'">'+v.charAt(0).toUpperCase()+v.slice(1)+'</button>'}).join("");
return '<div class="card" data-d="'+d+'"><div class="top"><h3>'+l[1]+'</h3><div class="tags"><span class="tag">'+TIER[l[5]]+'</span>'+(l[6]?'<span class="tag new">Added</span>':'')+'</div></div><p>'+l[2]+'</p><p><em>How: </em>'+l[3]+'</p><p class="t"><em>Trade-off: </em>'+l[4]+'</p><div class="dec">'+b+'</div></div>'}
function render(){var h="",n=0;
PL.forEach(function(p,pi){var c="";L.forEach(function(l,i){if(l[0]===pi&&show(i)){c+=card(i);n++}});
if(c)h+='<h2>'+p+'</h2><p class="pl">'+PD[pi]+'</p><div class="grid">'+c+'</div>'});
document.getElementById("list").innerHTML=h||'<p class="empty">Nothing here. Every layer has a decision.</p>';
var s={need:0,later:0,skip:0};L.forEach(function(l,i){if(D[i])s[D[i]]++});
document.getElementById("stats").textContent=s.need+" need, "+s.later+" later, "+s.skip+" skip, "+(L.length-s.need-s.later-s.skip)+" undecided";
var o="";[["need","NEED"],["later","LATER"],["skip","SKIP"]].forEach(function(g){var r=L.filter(function(l,i){return D[i]===g[0]});
if(r.length)o+=g[1]+"\n"+r.map(function(l){return "- "+l[1]+" ("+TIER[l[5]]+")"}).join("\n")+"\n\n"});
var u=L.filter(function(l,i){return !D[i]});if(u.length)o+="UNDECIDED\n"+u.map(function(l){return "- "+l[1]}).join("\n");
document.getElementById("out").value=o}
document.getElementById("list").addEventListener("click",function(e){var b=e.target.closest("button[data-i]");if(!b)return;
var i=b.dataset.i,v=b.dataset.v;if(D[i]===v)delete D[i];else D[i]=v;save();render()});
document.getElementById("filters").addEventListener("click",function(e){var b=e.target.closest("button[data-f]");if(!b)return;
F=b.dataset.f;[].forEach.call(this.children,function(c){c.setAttribute("aria-pressed",c===b)});render()});
document.getElementById("cp").addEventListener("click",function(){var t=document.getElementById("out"),m=document.getElementById("msg");
function fail(){t.focus();t.select();m.textContent="Select and copy the text above."}
try{navigator.clipboard.writeText(t.value).then(function(){m.textContent="Copied."},fail)}catch(e){fail()}});
render();
