/* Moteur des sphères en arborescence (catégories → sous-catégories) — Sylvergie
   La page définit window.FLAMME = { id, titre, sousTitre, couleur }
   Chaque notion : { id, flamme, type: "notion", parent, nom, definition, ordre }
   Enregistré dans le navigateur (IndexedDB), envoyé sur GitHub avec le reste. */
(function () {
  "use strict";
  const C = window.FLAMME;
  if (C.couleur) document.documentElement.style.setProperty("--flamme", C.couleur);
  document.title = "Sylvergie — " + C.titre;

  /* ---------- Base de données ---------- */
  const dbPromesse = new Promise((ok, ko) => {
    const r = indexedDB.open("sylvergie", 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("fiches")) {
        db.createObjectStore("fiches", { keyPath: "id" }).createIndex("flamme", "flamme");
      }
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  function requete(mode, action) {
    return dbPromesse.then(db => new Promise((ok, ko) => {
      const t = db.transaction("fiches", mode);
      const r = action(t.objectStore("fiches"));
      t.oncomplete = () => ok(r ? r.result : undefined);
      t.onerror = () => ko(t.error);
    }));
  }
  const charger = () => requete("readonly", s => s.index("flamme").getAll(C.id));
  const enregistrer = liste => requete("readwrite", s => { liste.forEach(n => s.put(n)); });
  const supprimer = ids => requete("readwrite", s => { ids.forEach(id => s.delete(id)); });

  /* ---------- État ---------- */
  let notions = [];
  const CLE_REPLIES = "sylvergie_replies_" + C.id;
  let replies = new Set();
  try { replies = new Set(JSON.parse(localStorage.getItem(CLE_REPLIES) || "[]")); } catch (_) {}
  const memoriserReplies = () => { try { localStorage.setItem(CLE_REPLIES, JSON.stringify([...replies])); } catch (_) {} };

  const $ = s => document.querySelector(s);
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const maintenant = () => new Date().toISOString();
  const enfantsDe = id => notions.filter(n => (n.parent || null) === id).sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  const descendants = id => enfantsDe(id).flatMap(e => [e.id, ...descendants(e.id)]);
  const cheminDe = n => {
    const ch = [];
    let p = n && n.parent ? notions.find(x => x.id === n.parent) : null;
    while (p) { ch.unshift(p.nom); p = p.parent ? notions.find(x => x.id === p.parent) : null; }
    return ch;
  };

  /* ---------- En-tête ---------- */
  $("#titre").textContent = C.titre;
  $("#sous-titre").textContent = C.sousTitre || "";
  $("#icone").innerHTML =
    '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="reflet" cx="36%" cy="32%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="currentColor"/><circle cx="50" cy="50" r="40" fill="url(#reflet)"/></svg>';
  $("#icone svg").style.color = "var(--flamme)";

  /* ---------- Affichage de l'arbre ---------- */
  function correspond(n, q) {
    return n.nom.toLowerCase().includes(q) || (n.definition || "").toLowerCase().includes(q);
  }
  // En recherche : on garde les notions qui correspondent et leurs parents
  function visibles(q) {
    if (!q) return null;
    const garder = new Set();
    notions.forEach(n => {
      if (!correspond(n, q)) return;
      let x = n;
      while (x) { garder.add(x.id); x = x.parent ? notions.find(p => p.id === x.parent) : null; }
    });
    return garder;
  }

  function afficher() {
    const q = $("#recherche").value.trim().toLowerCase();
    const filtre = visibles(q);
    const racine = $("#arbre");
    racine.innerHTML = "";
    const nb = notions.filter(n => !n.parent).length;
    $("#compteur").textContent = notions.length
      ? `${nb} forme(s) d'énergie · ${notions.length - nb} sous-catégorie(s)`
      : "";

    if (!notions.length) {
      const m = el("div", "message-vide");
      m.append(el("p", null, "Aucune forme d'énergie notée pour l'instant."));
      const b = el("button", "btn principal", "Ajouter la première");
      b.type = "button";
      b.addEventListener("click", () => ouvrirForm(null, null));
      m.append(b);
      racine.append(m);
      return;
    }
    const liste = branche(null, 0, filtre, q);
    if (!liste.children.length) {
      racine.append(el("div", "message-vide", "Rien ne correspond à ta recherche."));
      return;
    }
    racine.append(liste);
  }

  function branche(parentId, profondeur, filtre, q) {
    const ul = el("ul", profondeur ? "branche" : "branche racine");
    const freres = enfantsDe(parentId).filter(n => !filtre || filtre.has(n.id));
    freres.forEach((n, i) => {
      const li = el("li", "noeud niveau-" + Math.min(profondeur, 3));
      const enfants = enfantsDe(n.id);
      const ouvert = filtre ? true : !replies.has(n.id);

      const ligne = el("div", "noeud-ligne");
      const bascule = el("button", "bascule" + (enfants.length ? "" : " sans"), enfants.length ? (ouvert ? "▾" : "▸") : "•");
      bascule.type = "button";
      if (enfants.length) {
        bascule.setAttribute("aria-label", ouvert ? "Replier" : "Déplier");
        bascule.setAttribute("aria-expanded", String(ouvert));
        bascule.addEventListener("click", () => {
          if (replies.has(n.id)) replies.delete(n.id); else replies.add(n.id);
          memoriserReplies();
          afficher();
        });
      } else bascule.tabIndex = -1;

      const contenu = el("div", "noeud-contenu");
      const titre = el("div", "noeud-titre");
      titre.append(el("span", "noeud-nom", n.nom));
      if (enfants.length) titre.append(el("span", "noeud-nb", String(enfants.length)));
      contenu.append(titre);
      if (n.definition) contenu.append(el("p", "noeud-definition", n.definition));

      const actions = el("div", "noeud-actions");
      const bouton = (txt, titreAction, fn, cls) => {
        const b = el("button", "mini" + (cls ? " " + cls : ""), txt);
        b.type = "button";
        b.title = titreAction;
        b.setAttribute("aria-label", titreAction + " : " + n.nom);
        b.addEventListener("click", fn);
        actions.append(b);
      };
      bouton("+", "Ajouter une sous-catégorie", () => ouvrirForm(null, n.id), "plus");
      bouton("✎", "Modifier", () => ouvrirForm(n, n.parent || null));
      if (!q) {
        bouton("↑", "Monter", () => deplacer(n, freres, i, -1));
        bouton("↓", "Descendre", () => deplacer(n, freres, i, 1));
      }
      bouton("✕", "Supprimer", () => effacer(n), "danger-mini");

      ligne.append(bascule, contenu, actions);
      li.append(ligne);
      if (enfants.length && ouvert) li.append(branche(n.id, profondeur + 1, filtre, q));
      ul.append(li);
    });
    return ul;
  }

  async function deplacer(n, freres, i, sens) {
    const j = i + sens;
    if (j < 0 || j >= freres.length) return;
    const liste = freres.slice();
    [liste[i], liste[j]] = [liste[j], liste[i]];
    liste.forEach((x, k) => { x.ordre = k; });
    await enregistrer(liste);
    afficher();
  }

  async function effacer(n) {
    const sous = descendants(n.id);
    const msg = sous.length
      ? `Supprimer « ${n.nom} » et ses ${sous.length} sous-catégorie(s) ?`
      : `Supprimer « ${n.nom} » ?`;
    if (!confirm(msg)) return;
    const ids = [n.id, ...sous];
    await supprimer(ids);
    notions = notions.filter(x => !ids.includes(x.id));
    afficher();
  }

  /* ---------- Formulaire ---------- */
  const form = $("#formulaire");
  let cible = null; // { notion, parent }
  function ouvrirForm(n, parentId) {
    cible = { notion: n, parent: parentId };
    form.reset();
    const parent = parentId ? notions.find(x => x.id === parentId) : null;
    $("#titre-form").textContent = n ? "Modifier" : parent ? "Nouvelle sous-catégorie" : "Nouvelle forme d'énergie";
    const chemin = parent ? [...cheminDe(parent), parent.nom] : [];
    $("#chemin-form").textContent = chemin.length ? "Dans : " + chemin.join(" › ") : "";
    form.elements.nom.value = n ? n.nom : "";
    form.elements.definition.value = n ? n.definition || "" : "";
    $("#fenetre-form").showModal();
    form.elements.nom.focus();
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const nom = form.elements.nom.value.trim();
    if (!nom) { form.elements.nom.focus(); return; }
    const { notion, parent } = cible;
    const freres = enfantsDe(parent);
    const n = {
      ...(notion || {}),
      id: notion ? notion.id : nouvelId(),
      flamme: C.id,
      type: "notion",
      parent: parent || null,
      nom,
      definition: form.elements.definition.value.trim(),
      ordre: notion ? notion.ordre || 0 : (freres.length ? Math.max(...freres.map(f => f.ordre || 0)) + 1 : 0),
      cree: notion ? notion.cree : maintenant(),
      modifie: maintenant(),
    };
    try { await enregistrer([n]); } catch (err) { alert("Enregistrement impossible (" + err.message + ")."); return; }
    notions = notions.filter(x => x.id !== n.id).concat(n);
    if (parent) { replies.delete(parent); memoriserReplies(); }
    $("#fenetre-form").close();
    afficher();
  });
  $("#annuler-form").addEventListener("click", () => $("#fenetre-form").close());

  /* ---------- Barre d'outils ---------- */
  $("#nouvelle").addEventListener("click", () => ouvrirForm(null, null));
  $("#recherche").addEventListener("input", afficher);
  $("#tout-deplier").addEventListener("click", () => { replies.clear(); memoriserReplies(); afficher(); });
  $("#tout-replier").addEventListener("click", () => {
    notions.forEach(n => { if (enfantsDe(n.id).length) replies.add(n.id); });
    memoriserReplies();
    afficher();
  });

  $("#exporter").addEventListener("click", () => {
    const json = JSON.stringify({ sylvergie: 1, flamme: C.id, fiches: notions }, null, 1);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    a.download = `sylvergie-${C.id}-${maintenant().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#importer").addEventListener("click", () => $("#fichier-import").click());
  $("#fichier-import").addEventListener("change", async ev => {
    const fichier = ev.target.files[0];
    ev.target.value = "";
    if (!fichier) return;
    try {
      const data = JSON.parse(await fichier.text());
      const liste = (Array.isArray(data) ? data : data.fiches || [])
        .filter(n => n && n.id && n.nom && n.type === "notion")
        .map(n => ({ ...n, flamme: C.id }));
      if (!liste.length) { alert("Rien à importer dans ce fichier pour cette sphère."); return; }
      if (!confirm(`Importer ${liste.length} élément(s) ? Les éléments identiques seront remplacés.`)) return;
      await enregistrer(liste);
      notions = await charger();
      afficher();
    } catch (_) {
      alert("Ce fichier n'est pas une sauvegarde Sylvergie valide.");
    }
  });

  /* ---------- Démarrage ---------- */
  charger()
    .then(l => { notions = l.filter(n => n.type === "notion"); afficher(); })
    .catch(() => { afficher(); alert("Le navigateur bloque l'enregistrement (navigation privée ?)."); });
})();
