import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { CONTRACT, OPERATOR, EXPLORER, VALIDATORS, CLAIMS, STEPS, TXS } from "./data.js";

const $ = (s) => document.querySelector(s);
const chain = { ...studionet, rpcUrls: { default: { http: [`${location.origin}/api/rpc`] } } };
const readClient = createClient({ chain });
let account = null;
let writeClient = null;

const short = (a) => a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "";
const gen = (wei) => {
  const v = Number(BigInt(wei)) / 1e18;
  return `${v.toLocaleString("en-US", { maximumFractionDigits: 6 })} GEN`;
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg, error = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = error ? "error" : "";
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.add("hidden"), 12000);
}
async function read(fn, args = []) {
  const r = await readClient.readContract({ address: CONTRACT, functionName: fn, args });
  return typeof r === "string" && (r.startsWith("{") || r.startsWith("[")) ? JSON.parse(r) : r;
}

// ---------- navigation ----------
const TITLES = { overview: "Overview", validators: "Validators", claims: "Claims & Verdicts", act: "Bond Actions", txs: "Transactions", how: "How it works" };
function goto(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  $(`#view-${view}`).classList.remove("hidden");
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  $("#page-title").textContent = TITLES[view];
  location.hash = view;
}
document.querySelectorAll("#nav button").forEach((b) => b.onclick = () => goto(b.dataset.view));
document.querySelectorAll("[data-goto]").forEach((b) => b.onclick = () => goto(b.dataset.goto));
if (TITLES[location.hash.slice(1)]) goto(location.hash.slice(1));

// ---------- wallet ----------
async function connect() {
  if (!window.ethereum) { toast("No injected wallet found. Install MetaMask, then connect again.", true); return; }
  try {
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    account = accounts[0];
    writeClient = createClient({ chain, account, provider: window.ethereum });
    await writeClient.connect("studionet");
    $("#connect-btn").textContent = short(account);
    const badge = $("#role-badge");
    badge.classList.remove("hidden");
    badge.textContent = account.toLowerCase() === OPERATOR.toLowerCase() ? "Operator wallet" : "Connected wallet";
    toast(`Connected ${account} on GenLayer Studionet.`);
    window.ethereum.on?.("accountsChanged", () => location.reload());
    window.ethereum.on?.("chainChanged", () => location.reload());
  } catch (e) { toast(`Connect failed: ${e.message || e}`, true); }
}
$("#connect-btn").onclick = connect;

async function sign(label, fn, args, value = 0n) {
  if (!writeClient) { await connect(); if (!writeClient) return; }
  const log = $("#tx-log");
  if (log.querySelector(".muted")) log.innerHTML = "";
  const line = document.createElement("p");
  line.textContent = `${label}: waiting for wallet signature…`;
  log.prepend(line);
  try {
    const hash = await writeClient.writeContract({ address: CONTRACT, functionName: fn, args, value });
    line.innerHTML = `${esc(label)}: submitted <a target="_blank" rel="noreferrer" href="${EXPLORER}/tx/${hash}">${short(hash)}</a> — waiting for acceptance…`;
    const receipt = await readClient.waitForTransactionReceipt({ hash, status: "ACCEPTED", retries: 120, interval: 5000 }).catch(() => null);
    line.innerHTML = `${esc(label)}: <a target="_blank" rel="noreferrer" href="${EXPLORER}/tx/${hash}">${short(hash)}</a> ${receipt ? "accepted by consensus" : "submitted (check explorer for final status)"}.`;
    toast(`${label} submitted: ${hash}`);
    refresh();
  } catch (e) {
    line.textContent = `${label}: failed — ${e.message || e}`;
    toast(`${label} failed: ${e.message || e}`, true);
  }
}
const fd = (form) => Object.fromEntries(new FormData(form).entries());
const toWei = (g) => BigInt(Math.round(Number(g) * 1e6)) * 10n ** 12n;

$("#form-register").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  sign("register_validator", "register_validator", [f.validator_id.trim(), f.validator_addr.trim(), f.rules_text.trim(), toWei(f.bond_gen), BigInt(f.window)]); };
$("#form-bond").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  sign("post_bond", "post_bond", [f.validator_id.trim()], toWei(f.bond_gen)); };
$("#form-claim").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  sign("file_claim", "file_claim", [f.claim_id.trim(), f.validator_id.trim(), f.claim_text.trim(), f.evidence_text.trim(), f.cited_clause.trim(), BigInt(f.bps)]); };
$("#form-defense").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  sign("submit_defense", "submit_defense", [f.claim_id.trim(), f.defense_text.trim()]); };
$("#form-adjudicate").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  sign("adjudicate", "adjudicate", [f.claim_id.trim()]); };
$("#form-close").onsubmit = (e) => { e.preventDefault(); const f = fd(e.target);
  const which = e.submitter?.value || "close";
  if (which === "close") sign("close_registration", "close_registration", [f.validator_id.trim()]);
  else sign("withdraw_bond", "withdraw_bond", [f.validator_id.trim()]); };

// ---------- live reads ----------
function validatorCard(v) {
  const bond = Number(BigInt(v.bond_wei)) / 1e18 || 1;
  const pct = (w) => Math.max(0, (Number(BigInt(w)) / 1e18 / bond) * 100);
  return `<div class="card"><h3>${esc(v.validator_id)} <span class="tag">${esc(v.status)}</span></h3>
    <dl class="kv">
      <dt>Validator</dt><dd>${esc(v.validator_addr)}</dd>
      <dt>Bond</dt><dd>${gen(v.bond_wei)} · defense window ${esc(v.defense_window_secs)}s</dd>
      <dt>Held / slashed / returned</dt><dd>${gen(v.held)} / ${gen(v.slashed_paid)} / ${gen(v.returned)}</dd>
      <dt>Open claims</dt><dd>${esc(v.open_claims)}</dd>
      <dt>Conserved</dt><dd>${v.conserved ? "yes — held + slashed + returned = bond" : "check on-chain record"}</dd>
      <dt>Snapshot hash</dt><dd>${esc(v.snapshot_sha256)}</dd>
    </dl>
    <div class="bar"><i class="seg-held" style="width:${pct(v.held)}%"></i><i class="seg-slash" style="width:${pct(v.slashed_paid)}%"></i><i class="seg-ret" style="width:${pct(v.returned)}%"></i></div>
    <div class="legend"><span>■ held</span><span>■ slashed paid</span><span>■ returned</span></div>
    <details><summary>Sealed conduct rules</summary><blockquote>${esc(v.rules_text)}</blockquote></details></div>`;
}
async function refresh() {
  try {
    const [version, stats, ...vals] = await Promise.all([
      read("get_protocol_version"), read("get_stats"),
      ...VALIDATORS.map((id) => read("get_validator", [id])),
    ]);
    $("#net-dot").classList.add("ok");
    $("#net-label").textContent = `GenLayer Studionet · ${version} · live`;
    const cards = [
      ["Validators registered", stats.validators_registered],
      ["Bonds posted", stats.bonds_posted],
      ["Claims filed", stats.claims_filed],
      ["Claims adjudicated", stats.claims_adjudicated],
      ["Total slashed", gen(stats.total_slashed ?? stats.total_slashed_wei ?? 0)],
      ["Total returned", gen(stats.total_returned ?? stats.total_returned_wei ?? 0)],
    ];
    $("#live-stats").innerHTML = cards.map(([k, v]) =>
      `<div class="card stat"><span>${esc(k)} · live on-chain</span><strong>${esc(v)}</strong></div>`).join("");
    $("#validator-cards").innerHTML = vals.map(validatorCard).join("");
    $("#conservation").innerHTML = vals.map((v) => {
      const bond = Number(BigInt(v.bond_wei)) / 1e18 || 1;
      const pct = (w) => Math.max(0, (Number(BigInt(w)) / 1e18 / bond) * 100);
      return `<p><strong>${esc(v.validator_id)}</strong> — bond ${gen(v.bond_wei)}</p>
        <div class="bar"><i class="seg-held" style="width:${pct(v.held)}%"></i><i class="seg-slash" style="width:${pct(v.slashed_paid)}%"></i><i class="seg-ret" style="width:${pct(v.returned)}%"></i></div>
        <div class="legend"><span>held ${gen(v.held)}</span><span>slashed ${gen(v.slashed_paid)}</span><span>returned ${gen(v.returned)}</span></div>`;
    }).join("");
    const verdicts = await Promise.all(CLAIMS.map(async (c) => {
      const [claim, verdict] = await Promise.all([read("get_claim", [c.id]), read("get_verdict", [c.id])]);
      return { ...c, claim, verdict };
    }));
    $("#verdict-cards").innerHTML = verdicts.map(({ title, claim, verdict }) => `
      <div class="card"><h3>${esc(title)}</h3>
        <p><span class="outcome ${String(verdict.outcome || claim.outcome).toLowerCase()}">${esc(verdict.outcome || claim.outcome || claim.status)}</span>
        · slash ${esc(verdict.slash_bps ?? claim.slash_bps)} bps · ${gen(verdict.slash_amount ?? claim.slash_amount ?? 0)} to challenger</p>
        <blockquote>“${esc(verdict.quote || "")}”</blockquote>
        <p class="muted">Clause: ${esc(verdict.clause || claim.cited_clause)}</p>
        <p>${esc(verdict.reason || "")}</p>
        <p class="muted">Challenger ${esc(claim.challenger)} · requested ${esc(claim.requested_bps)} bps · status ${esc(claim.status)}</p></div>`).join("");
  } catch (e) {
    $("#net-label").textContent = "GenLayer Studionet · read failed, retrying";
    toast(`Live contract read failed: ${e.message || e}`, true);
  }
}
$("#lookup-validator-btn").onclick = async () => {
  const id = $("#lookup-validator").value.trim();
  try { const v = await read("get_validator", [id]); if (!v) throw new Error("not found");
    $("#validator-result").innerHTML = validatorCard(v); }
  catch (e) { $("#validator-result").innerHTML = `<p class="muted">No validator “${esc(id)}” on this contract yet. Register it in Bond Actions.</p>`; }
};
$("#lookup-claim-btn").onclick = async () => {
  const id = $("#lookup-claim").value.trim();
  try {
    const [claim, verdict] = await Promise.all([read("get_claim", [id]), read("get_verdict", [id])]);
    $("#claim-result").innerHTML = `<pre>${esc(JSON.stringify({ claim, verdict }, null, 2))}</pre>`;
  } catch (e) { $("#claim-result").innerHTML = `<p class="muted">No claim “${esc(id)}” on this contract yet.</p>`; }
};

// ---------- static sections ----------
$("#contract-link").href = `${EXPLORER}/address/${CONTRACT}`;
$("#foot-contract").textContent = CONTRACT;
$("#steps").innerHTML = STEPS.map(([t, d]) => `<li><strong>${esc(t)}.</strong> ${esc(d)}</li>`).join("");
function renderTxs(filter = "all") {
  $("#tx-table").innerHTML = `<table><thead><tr><th>Transaction</th><th>Result</th><th>Explorer</th></tr></thead><tbody>${
    TXS.filter(([, , k]) => filter === "all" || k === filter).map(([label, tx, , result]) =>
      `<tr><td>${esc(label)}</td><td>${esc(result)}</td><td><a target="_blank" rel="noreferrer" href="${EXPLORER}/tx/${tx}">${short(tx)} ↗</a></td></tr>`).join("")
  }</tbody></table>`;
}
renderTxs();
$("#tx-filter").onchange = (e) => renderTxs(e.target.value);
const calc = () => {
  const held = Number($("#calc-held").value || 0), bps = Number($("#calc-bps").value);
  $("#calc-bps-label").textContent = bps;
  $("#calc-out").textContent = `${(held * bps / 10000).toLocaleString("en-US", { maximumFractionDigits: 6 })} GEN`;
};
$("#calc-held").oninput = calc; $("#calc-bps").oninput = calc; calc();
refresh();
setInterval(refresh, 60000);
